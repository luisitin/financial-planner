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

## Run 2 (from fd67891, the lead's move of 7064fda onto 6a1ff21)
### (3) p3-assets-kind-default, p3-assets-form-long: done
- Reproduced in shots/3-assets-before.png (11 boxes, Kind on "Electronics and computers"). After: 3-assets-after.png,
  3-assets-guess-after.png ("Sofa" -> Furniture), 3-assets-320-dark-after.png. Read: right at 390 and 320 dark.
- Kind "Choose one" + required; guessKind(name) on the name box's change; four boxes first, seven `more: true` (moreHeld false
  for a new one); onSubmit refuses a blank name or kind with ui.fieldError (also makes S9 hold in Node: two drawings saved
  different random ids). Worth a look via rest(first 3); "How" via part(kind how, the vocabulary title: S4).
- first view balance/assets: 191 words / 10 boxes -> 123 / 4 (known.json boxes 10 -> 4). No compute.js in the diff.
- Tests: tests/ue-e3-own.test.mjs (3 new), assets module.test.mjs S11 (new). assets + explain: pass.
### (4) rest of p3-months-disagree: done
- Cash on hand: the "Usable today" card lists counted accounts, then "$11,500 more is set aside for goals (not counted)"
  (compute's earmarked, Net worth's words) and the goal's accounts. Before: shots/4-5-liq-before.png; after:
  shots/4-liq-aside-after.png. Test in tests/ue-e3-own.test.mjs (same words as Net worth's cashLine). No compute.js.
- For the lead (balance/statement, claude-a): its cushion line should read balance/liquidity compute's runwayMonths and say
  "covers 0.9 months of the bills you have to pay", with "$11,500 more is set aside for goals", linking to Cash on hand.
### (5) p3-liq-first-view: done
- Before shots/4-5-liq-before.png; after 5-liq-first-view-after.png, 5-liq-full-after.png, 5-liq-aim-after.png (3 months
  tapped, green line with Undo), 5-liq-ruth-after.png, 5-liq-320-dark-after.png. Read: right at 390 and 320 dark.
- first view balance/liquidity 310 words / 18 figs -> 196 / 7 (known.json 310/18 -> 200/7). No compute.js.
- Tests: liquidity module.test.mjs S11 (new); the 21 test files that read balance/liquidity: 24555 pass, 0 fail; ud-d1-way-on
  + alerts: 57 pass.
- Words changed on purpose: "Your usable cash covers 0.9 months of bills;" -> "... of the bills you have to pay;"; "more in
  cash you can use gets you" -> "more in cash gets you"; the "(<amount> after tax, bills and saving)" aside dropped; "target:
  6 months ($28,610)", "The target is 6 months ...", "Change how many months ›" link and the tiles "Months of bills covered"
  / "Emergency fund target" gone (chips "Months to aim for:"; the choice's label keeps "Change how many months").
- For the lead: qa/households/run.mjs (not mine) scrapes the tiles "Months of bills covered" and "Emergency fund target"
  for its runwayMonths / efTarget columns; read them from "<n> months covered" and the sentence, or from compute.
### (10) the other pages: done (Accounts, What you own, Rental)
- Before: shots/11-accounts-before.png, 3-assets-before.png, 10-rental-before.png (all asked through window.confirm).
- After: shots/10-assets-remove-after.png, 10-accounts-remove-after.png, 10-rental-remove-320-dark-after.png. Walk
  (tools/walk10.mjs, port 9791): Remove -> "Sofa removed. Undo" -> Undo -> "Sofa is back."; the same for a saved day's
  balance and a rental. The Accounts "Balances by day" fold opens when it holds the line.
- Tests: tests/ue-e3-own.test.mjs (3 new: no pop-up, the plan changes, the line where the row stood, Undo puts it back);
  assets, accounts, rental, insurance/property, followups-rental, followups-fix1: 93 pass. first-view unchanged
  (assets 123/4/4, accounts 115/1/4, rental 79/0/5). No compute.js.
### Run 2 checks
- Named lists (first-view*, first-view/*, more, modules, wording*, static-host, ue-e3-own): 447 pass, 0 fail, 12 todo (claude-a's lane).
- npm run -s check: OK. leak-guard --worktree: OK.
- WIDE list (tests/*invariance*, module tests beside invariance*.json, guide, glossary): started; when this run had to report
  it had 110 ok and 1 not ok: the glossary's "every money abbreviation" test, which found the literal "UL" in
  balance/accounts view.js. Fixed: the check now reads the list's class, not its tag name; folded into the item 10 commit
  (4702ac3); glossary + ue-e3-own re-run: 42 pass, 0 fail. The rest of the wide list had not finished: the next run should
  re-run it (output in tools/wide.out). Known from run 1: one-figure-invariance, ud-d3-invariance, worked-balance-invariance
  digest Net worth's redrawn page (see above).
- Commits now: fd67891, 4665529, 71564ca, bddbade, 4702ac3.

## Run 3 (items 6, 7, 8, 9, 11 and the stored-digest tests)
### (6) p3-purchase-empty-wrong: done, commit 5d1a318
- Reproduced: shots/6-purchase-empty-before.png ("$0 Left over each month", green "Fits ... $0 still spare", "not this much
  usable cash"), 6-reno-empty-before.png ("Usable cash is $0"). After: 6-purchase-empty-after.png, 6-reno-empty-after.png,
  6-purchase-family-after.png (unchanged answer), 6-purchase-320-dark-after.png. Read: right.
- purchase/view.js missingFor(plan, today) (pure; next-best-action monthOf().needs + an owned account by ACCOUNT_TYPES side),
  shared by renovation/view.js. Also: list empty but month short -> amber "Needs $X a month more than you have left." (was green).
- first view: purchase 200/9 -> 164/7 words/figures; renovation 260/13 -> 257/12. No compute.js.
- Tests: tests/ue-e3-home.test.mjs (5); purchase, renovation, golden-property-goals, known-pages, pages-followup-b,
  wording-left, guesses module: 24202 pass, 0 fail. check OK, leak-guard OK.
### (7) p3-home-year-cost-silent, p3-home-ahead-unlabelled (+ Your home's half of p3-proj-precision and p3-todays-dollars-two-meanings): done, commit 77e09c7
- Before shots/7-home-before.png. After 7-home-after.png (full), 7-home-320-dark-after.png, 7-home-saved-after.png, 7-home-ruth-after.png.
- Walk (tools/walk7.mjs, port 9791): "Add them ›" -> #/property/home?show=propertyTax, the details open with the tax box in
  view; type 6800 / 2400, Save -> "Saved. A year of owning it is now $29,353.", the line is gone; reload: A year $29,353; Back ok.
- notCounted(lines) pure in home/view.js; Ahead rounded by retirement/projection compute's roundShown (the design log's rule);
  "Not in today's dollars." -> "In the dollars of that year, rounded."; details 10 boxes -> 4 (+6 under More details, open by
  themselves only for the person's own figure: moreHeld false otherwise).
- Decided: a new home entry's id is `home-<account id>` (was ui.uid()) so the qa S9 check (Save writes the same with the fold
  open or shut) holds; the id is only a key, nothing reads its form.
- first view property/home 305/26/10 -> 283/26/4; known.json lowered (310/26/10 -> 290/26/4; purchase empty 200/9/2 -> 170/7/1).
- Tests: tests/ue-e3-home.test.mjs +4 (9 total); home module + 8 test files that read the page: 15450 pass, 0 fail. No compute.js.
### (8) j2-F28 home goal for an owner: done, commit 80725b2
- Before shots/8-house-before.png (family owns a $380,000 home; the page never said so). After 8-house-after.png,
  8-house-renter-after.png (Jordan also owns: card shown), 8-house-320-dark-after.png. Read: right.
- movingFrom(plan, today) in goals/house/view.js reads property/home compute's sale.net (Your home's "You would keep",
  $92,200 for the family: the same figure, pinned by a test). Words only: compute unchanged; the card says the figures below
  count only savings. Hero "Your next home" with a shorter lede for owners.
- To keep the first view within known.json (it rose to 274/26 at first), the breakdown is under "How the sale is counted"
  (part kind item) and the lenders' 28%/36% paragraph moved into "How this is worked out" (kind how) for everyone:
  goals/house plan 232/20 -> 228/17 (known.json 250/20 -> 230/17).
- Test changed on purpose: modules/goals/house/module.test.mjs C9 S11 (R17) openParts now lists `rules: false` beside figures.
- For the lead (Get started, overview/setup: not mine): the home question should ask "Do you own your home now?" and, if
  yes, "Would you sell it to buy the next one?"; with "yes" the house goal could count the sale (compute's saved = savings +
  movingFrom().net) - a figure change I did not make without that answer.
- Tests: ue-e3-home 12 pass; house module 35 pass; uc-c3-empty-pages 39 pass (with house). check OK.
### (9) j2-F29 life insurance first view: done, commit 09c6674
- Before shots/9-life-before.png (the family: one person short). After 9-life-after.png and 9-life-320-dark-after.png
  (one short: unchanged on purpose), 9-life-two-390-after.png / 9-life-two-320-dark-after.png (Bo $12,000 a month, Ana
  $1,500 biweekly: both short: two lines, the usual cover once, "Why these amounts" shut).
- Decided: one person short keeps its two sentences: a fold holding one figure and 38 words failed the first-view rule S7
  ("show it instead"), and the headline already says the amount. The person cards' "How it is worked out" paragraphs and
  the chips that would write a policy were not built (first view only; chips write data).
- first view insurance/life-needs unchanged for the family (390/15). Tests: ue-e3-home 14; life-needs module 76: pass.
### (11) words: done, commit c9c87da (Your home's Ahead rounding and "In the dollars of that year" landed in 77e09c7)
- Before: shots/11-rvb-before.png, 11-reno-before.png, 11-accounts-before.png. After: 11-rvb-after.png, 11-rvb-320-dark-after.png,
  11-reno-after.png, 11-accounts-after.png.
- p3-realestate-word: Your home's empty card and Renovation "(type: A home or land)"; Accounts' picker and line, Update my
  balances' row type through net-worth compute's typeName (views only; compute labels untouched).
- p3-todays-dollars-two-meanings: Renovation "counting what your cash would have earned" (3 places); Rent or buy "In the
  dollars of that year, rounded."; Your home in 77e09c7.
- p3-proj-precision: Rent or buy's ahead/buyer/renter through roundShown.
- Test changed on purpose: modules/balance/update/module.test.mjs ("$ Real estate ·" -> "$ A home or land ·").
- Tests: ue-e3-home 17 pass; 21 files that read these pages: all pass (39790 + re-run of update/share-link 33).
### Stored-digest tests (Net worth redrawn on purpose): done, commit 7a67b68
- Read how batch ud handled it (tests/ud-d3-words-back.mjs, commit f20b979: words put back before the digest, stored digests
  met as they stand). Same spirit here:
  - tests/ue-e3-words-back.mjs (new): typeNamesBack (Net worth's plain type names back to labels: Account detail and Update my
    balances changed on purpose in c9c87da) and accountsBack (also takes out the one style rule Account detail gained for its
    Remove line in 4702ac3).
  - tests/worked-balance-invariance.test.mjs: page update / page accounts digests read the words back and are met exactly as
    stored; "page net-worth" and "page net-worth add" (the redrawn page's text) are left out with a comment; every READER
    digest (Net worth's compute included) and every writer digest still compared (>= 45*108).
  - tests/one-figure-invariance.test.mjs: netWorthPage left out with a comment, as batch uc left incomePage out; the netWorth
    compute digest and the seven others still compared, plus a check that every plan carries Net worth's figure digest.
  - modules/balance/net-worth/module.test.mjs special-invariance: as run 1 left it (compute digests only, JSON untouched).
  - No stored digest was rewritten; no PRINT=1.
- Proof no figure moved: no compute.js / keeping.js / core file in `git diff 6a1ff21` (empty stat). And tools/cmp-compute.mjs
  (scratch) digests 12 computes (net-worth, assets, accounts, liquidity, update, home, purchase, renovation, rent-vs-buy,
  rental, goals/house, life-needs) over 32 invented plans (every qa/fixtures *-plan, the 14 archetypes, 4 personas, empty) in
  this worktree and in the base copy (6a1ff21): 384 digests, 0 differ.
### Late fixes
- 1337e48 / 3506cc8: Renovation's words over budget (381/380) -> "counting what cash earns", note "That allows for the 6.1% a
  year your cash could earn meanwhile" (keeps the wording sweep's pinned "allows for the"): 376 words; Rent or buy share test
  pins the rounded figure (roundShown).
### Run 3 checks
- Named list (first-view/*, more, modules, wording*, static-host, ue-e3-own, ue-e3-home, property/*, accounts, update, house,
  life-needs): 763 tests, 749 pass + 12 todo (claude-a's lane), 2 failed -> both fixed in 3506cc8 and re-run: 61 pass, 0 fail.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- WIDE list (29 tests/*invariance*, 8 module tests beside invariance*.json, guide, glossary): 563 tests, 562 pass, 1 fail:
  tests/ud-d3-invariance.test.mjs "the words did change somewhere" - the lead's known failure (../../base is newer here).
- first-view known.json lowered: property/home 310/26/10 -> 290/26/4; property/purchase empty 200/9/2 -> 170/7/1; goals/house
  plan 250/20 -> 230/17. None raised.

## For the lead (run 3)
- Get started (overview/setup, not mine): the home question should ask "Do you own your home now?" and "Would you sell it to
  buy the next one?"; with yes, goals/house compute could count movingFrom().net in `saved` (a figure change I left out).
- balance/statement (claude-a): as run 2 says, its cushion should read balance/liquidity's runwayMonths and words; it also
  names types by label ("Real estate"): use net-worth compute's typeName.
- No button an ask of the path names was renamed or removed this run (guide module test passes).
- design-log.md has five new entries for docs/DESIGN_LOG.md (items 6, 7, 8, 9, 11).

## Not done (run 3)
- j2-F28 part 2 (two homes in one tile row) was already fixed on the base ("An example home a month"); part 3 (title "Buying a
  home") is the registry title, not mine.
- j2-F29: the per-person cards' "How it is worked out" paragraphs were not folded and the policy chips were not built (first
  view only; chips write data). One person short keeps its two sentences (S7).
- p3-proj-precision on balance/projection is claude-a's.
