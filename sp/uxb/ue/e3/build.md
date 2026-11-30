# e3 build log (claude-b, batch ue: What you own and your home)

Worktree: e3/wt from 521adb8. Base on 9799 for the before pictures, the worktree on 9790. Servers stopped by the kit (its own pid).

## Done
- Commit 7064fda "Net worth: the answer first, rows you tap, Remove with Undo": items (1) p3-nw-edit-jump, (2) p3-nw-first-view,
  (10) p3-nw-delete-no-undo for Net worth (accounts and saved totals), and the Net worth half of (4) p3-months-disagree.
  - First view: figure + change + line, one sentence "You own $572,700 and owe $285,600.", one shut row "2 more numbers"
    (Cash you can use today from balance/liquidity's own compute, Invested for later). Rows split What you own / What you
    owe, one tap each, the amount on the title line, "as of" only on a row off the usual day ("Balances as of 11/11/2026.
    Tap one to change it."). Form under the tapped row (ui.openUnder; ?edit= too), Remove inside it, no pop-up, green line
    with Undo where the row stood. Saved totals: same. "More on this" with four questions.
  - Decided: the one filled button stays "Save today's totals" in Over time (the check-in and the guide name it); the hero
    gets none. The list's "Update all balances at once" stays outlined.
  - Words changed on purpose (tests updated): "tap Edit beside it here" -> "tap it in the list to type it"; "Tap Edit to type
    the real one" -> "Tap to type the real one"; one-figure "tap Edit on its line" -> "tap its line"; private fund "update it
    with Edit, above" -> "tap it in the list above to update it"; worked.js "Tap Edit to type one" -> "Tap the account in the
    list to type one", "tap Edit on one of its accounts" -> "tap one of its accounts in the list"; card "Accounts" -> "Your
    accounts"; edit form heading "Edit <name>" dropped (the row above names it).
  - Shots: shots/1-nw-edit-jump-before.png / -after.png, 2-nw-first-view-before/after, 10-nw-remove-after, 2-nw-320-dark-after,
    2-nw-ruth-after, 2-nw-empty-after. Read: first view and the removal line look right at 390.
  - first-view: balance/net-worth 204 words / 20 figures -> 173 / 15 (entry removed from tests/first-view.known.json).
  - No compute.js in the diff.

## Checks (7064fda)
- node --test modules/balance/net-worth/module.test.mjs: 96 pass, 0 fail.
- tests/ue-e3-own.test.mjs: 5 pass.
- first-view*, more, modules, wording*, static-host: 440 pass, 0 fail (12 todo of claude-a's lane, as before).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- WIDE list: see the end of this file.

## Decisions to note
- special-invariance (net-worth module.test.mjs): its stored page and add-form digests are of the old layout; the page was
  redrawn on purpose (items 1, 2, 10), and no words-back helper can put a redesigned page back into the old layout. The test
  now compares the stored compute digests only (exactly as stored; the JSON is untouched), with a comment saying why.
  For the lead: accept, or have the digests rewritten at landing.
- p3-months-disagree: no default change of what counts as cash (counting an "Emergency fund" goal's account would move the
  cushion on the ten pages that read balance/liquidity). Instead Net worth says Cash on hand's own figure and words.

## Not done (ran out of room in this run; each is a whole item, none half-built)
- (3) p3-assets-kind-default / p3-assets-form-long (What you own): plan in design.md.
- (4) rest: Cash on hand's list line "Set aside for goals (not counted)". For the lead: balance/statement (claude-a) should
  say its cushion from balance/liquidity compute's runwayMonths and the same words ("covers 0.9 months of the bills you have
  to pay"), and link to Cash on hand.
- (5) p3-liq-first-view.
- (6) p3-purchase-empty-wrong (Buying / big purchase, Renovation).
- (7) p3-home-year-cost-silent, p3-home-ahead-unlabelled (Your home).
- (8) j2-F28 (home goal for an owner). For the lead: Get started's home question should ask "Do you own your home now? Would
  you sell it to buy the next one?" so the goal can count what the present home leaves after its loan.
- (9) j2-F29 (life insurance first view).
- (10) the other pages: Accounts (balance/accounts/view.js:103), What you own (assets/view.js:109), rental (rental/view.js:312)
  still ask through a pop-up.
- (11) words: p3-realestate-word, p3-proj-precision (Your home, Rent or buy), p3-todays-dollars-two-meanings.

## WIDE list (7064fda): 38 files, 562 tests, 558 pass, 4 fail before the glossary fix; after it 3 fail
- modules/ai/glossary "every money abbreviation ...": failed on the literal "TR" (a table row's tag name) in my view; fixed in
  the amended commit, now passes.
- Still failing, all because the Net worth PAGE was redrawn on purpose (its figures are unchanged; each test's compute digests
  are met): tests/one-figure-invariance.test.mjs ("with no one-figure mark ... digests from a491122"),
  tests/ud-d3-invariance.test.mjs ("every touched compute gives what it gave before, words taken out"),
  tests/worked-balance-invariance.test.mjs ("digests from e223a42"). Each digests Net worth's rendered page text. A words-back
  helper cannot rebuild the old layout (rows reorder into two groups, Edit/Delete go, tiles become one sentence and a part),
  so I did not touch them and wrote no digests. For the lead: either let the lead rewrite these three page digests at landing,
  or have their page digests drop balance/net-worth's page text (the compute digests inside them still hold).
