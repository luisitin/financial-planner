# uf / f1 build log (round 1: items 1 to 5)

Worktree: .../uxb/uf/f1/wt (detached from b6bfb65). Before: base on 9779; after: wt on 9770.
Scripts: .../uxb/uf/f1/look.mjs (16 pages + 4 item pages; 390 light, and dark/320/Largest for Dashboard, Budget, Roth
conversions, Settings; amounts hidden for Dashboard; measures sideways scroll, buttons < 44 px, solid accent things on the
first screen, chosen-chip contrast, button-to-words gaps < 6 px, tick boxes off their label's row, strike-through, info
notices; again with every fold opened), .../uxb/uf/f1/items.mjs (item pictures, before/after).

## Reproduced on the old app (shots/*-before.png)
- 1: real. Monthly check-in "October" and Quick answers "30 years" are solid blue beside the filled button (1-monthly, 1-quick).
- 2: partly real. Settings "Test the connection" / "Try again" sit 0 px over their words; Monthly check-in's
  "Finish the October check-in" touches the note box; Your plan's "Start the October check-in" touches the link under it.
  The reviewer's Emergency fund and Will the money last? cases no longer show at b6bfb65 (the pages changed). The Dashboard's
  separate Undo button is gone (Undo is inside the green line now), so p1-33's first case is fixed already.
- 3: real. Expenses' edit form "I must pay this" over a lone box; Budget "Add an envelope" on "Category"; Income
  "Add an income" on "What is it"; Will the money last? "My spending figure already includes health insurance".
  Credit score's three bureau ticks were already laid out by the page itself (d2-P11): p4-score-checkbox-layout fixed there.
- 4: real. Withdrawal order stacks 3 blue bordered boxes; Roth conversions 2.
- 5: real. The guide's list strikes through "The questions"; Monthly check-in says Done in green, no strike.

## Item 1 (commit 1)
.chip.on = accent-soft + inset 2 px accent edge + accent-ink, weight 700. Census (qa/first-view-lib.mjs) already skipped
chips: no first-view count moves. Measured contrast 5.82 light, 7.83 dark. Decision: no check mark added globally (it
would widen chips and re-wrap rows at 320 px); Will the money last? keeps its own.
Checks: tests/uf-f1-look.test.mjs, base-css, look, spark, first-view/1: 86 pass, 0 fail.

## Items 2 to 5 (commits bfe8420, cb19a22, 58d8e16, fb8ad7f)
- 2: rhythm block in base.css (rows of buttons and lone buttons in a card/part; gapped rows untouched). frame.js NOT changed:
  the guide strip's two text buttons are both `gb-textbtn` now, same box, so baseline = center; tests/ub-b2-shell.test.mjs pins
  "baseline" from an earlier decision. Measured (look.mjs, all folds open): Your plan touch 1 -> 0, Settings 2 -> 1.
- 3: dom.js form(): checkbox label gets class field-tick (grid: box, words; 44 px; help under words); isExample/exampleHint
  hide a "for example"/"e.g." help while the box holds a value (input/change/reset). base.css: .field-tick rules and
  `:is(h2,h3,h4) + (div:empty +) form` 12 px. Measured: Will the money last?'s settings tick own-row -> one row.
- 4: .notice.info = transparent edge, panel-2, text-2. Census of info notices (infos.mjs, family on every usable page,
  retiredCouple on retirement/taxes/estate/insurance): see "for the lead".
- 5: no line-through in base.css.

## Checks (final)
- tests/uf-f1-look.test.mjs: 9 pass.
- Required list (first-view*, first-view/*, more, modules, wording*, static-host, ui-*, base-css, look, ub-b2-shell, uf-f1):
  561 tests, 549 pass, 0 fail, 12 todo (claude-a's wording slips, pre-existing).
- Module tests of pages whose forms changed (expenses, income, budget, credit-score, goals, liabilities, contacts, refinance,
  health, ai/notes) + ui-*: 368 pass, 0 fail.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK (3168 files).
- First-view census (qa/first-view-node.mjs) for 19 pages, base vs worktree: every count identical (only the timing column
  differs). tests/first-view.known.json untouched.
- WIDE list (40 files: tests/*invariance*, module tests of every folder with invariance*.json, guide, glossary): 564 tests,
  563 pass, 1 fail: tests/ud-d3-invariance.test.mjs "the words did change somewhere". Not mine: that test compares against
  the sibling checkout ../../base, which for this worktree is uxb/uf/base = b6bfb65, whose computes are byte-identical to the
  worktree's (no compute.js in my diff: `git diff --stat b6bfb65` = CHANGELOG, base.css, dom.js, CONVENTIONS, the new test),
  so its "something differed" assertion cannot hold here; its figure assertions all passed. No words-back helper needed (no
  stored digest failed).
- Pictures: look.mjs before/after for 16 pages + 4 (390 light; Dashboard, Budget, Roth conversions, Settings also dark, 320,
  Largest; Dashboard amounts hidden): no sideways scroll, no button under 44 px, before or after; solid accent things on the
  first screen: Monthly check-in 2 -> 1, Quick answers 1 -> 0 (the chosen chip); chosen-chip contrast >= 5.17 everywhere
  (page-local tints) and 5.8 with the kit's. Item pictures shots/<item>-before.png / -after.png, read.
- Walk (walk.mjs, family): Expenses > Eating out > tap the words "I must pay this" ticks it (row 44 px) > Save changes >
  "Eating out saved: $350 a month." > reload: essential kept > Back to the Dashboard; Budget (blank plan): Add an envelope with
  the tick > "Envelope added.". No page errors.

## For the lead
- Pages that stack three or more information boxes (fold them into one "What this assumes" part, page work):
  retirement/withdrawal-order (retired couple: 3), taxes/projection (retired couple: 3). Two in a row: taxes/estimated
  (family), retirement/roth-conversions (retired couple).
- Pages that still strike a done thing through in their own CSS (item 5 rule): modules/taxes/documents/view.js
  (.td-got .td-form, claude-a's lane), modules/household/life-events/view.js (.le-done .le-text).
- Local `.chip.on` tints that now equal the kit's and may go: overview/setup, debt/payoff, balance/liabilities,
  cashflow/expenses, cashflow/income, cashflow/sinking-funds (CHIP_TINT). retirement/projection keeps its own (check mark,
  text colour) on purpose.
- Settings: "Try again" (AI assistant) sits in a classless holder div, so the words under it still touch it (0 px); the page
  could put the muted line inside the holder or wrap it in ui.row's sibling.
- Net worth (owner-chosen row layout kept): the second line's amount sits 1 px under Edit/Delete on each row (.rec-head);
  a page-scoped 4 px top margin on the row's second line would separate them.
- The three other step lists (Monthly check-in, Next best action, Dashboard checklist) are drawn by their pages; p1-24's
  "draw all four with ui.steps" is page work.
- No button was renamed or removed: the guide's asks are untouched.

## Not done
- frame.js row of the two text buttons: not changed (already one size and one line; a test pins its baseline).
- Item 2's Emergency fund and Will the money last? cases from j1 no longer reproduce at b6bfb65; the Dashboard's separate
  Undo (p1-33) is gone already (Undo is inside the green line). Nothing to do for those.
- p1-33's "one width for a page's filled button under 520 px" was not part of this item's brief (the rhythm rule only).

# Round 2 (items 6 to 10)
Scripts: .../uxb/uf/f1/items2.mjs (item pictures and measures, before on base 9779, after on wt 9770); look.mjs reused.

## Item 6 (p1-25): pills on their row
- Reproduced (6-alerts-before.png): at b6bfb65 an earlier fix had already moved the pill under the title flush left, so each
  row is one line taller ("Emergency fund is thin" / "fix now" / detail): pill 25-70 px under the title's top.
- Built: base.css `.page-list .t:has(> .pill):not(:has(> .pill ~ .pill))` flex row, words flex 1 min-width 0, pill flex none
  margin-left auto; alerts/view.js: title in a span, pill inside .t (STYLE's .al-pill rules gone; .pill.bad kept).
  Decision: only one pill; two or more keep flowing (Pay off debts orders, Categorize, Categories, Ledger, Debts with two).
- Measured after: every pill 1 px under its title's top, 20 px from the row's right edge, 390 and 320 dark. Pictures read:
  6-alerts-after, 6-alerts-320dark-after, look Debts 390, Budget 320. look.mjs on Budget (4 variants), Debts, Needs attention:
  no sideways scroll, no short button, touch 0, filled counts as before.
- Tests: uf-f1-look item 6; overview/alerts module test: 51 pass 0 fail (with uf-f1-look).

## Item 7 (p13-hero-size): short intros
- Reproduced (7-backups-before.png, 7-audit-before.png): Backups' lede 7 lines at 390, 9 at 320 dark; Change log 4; both in
  a plain white card while Help and Methods use `card accent hero`.
- Built: ui.intro(first, rest) in dom.js (a lede, a hidden rest with an id, a 44 px quiet text button More/Less with
  aria-expanded and aria-controls; `.hidden` set as a property so the fake DOM sees it too); base.css `.intro` rules (no
  fill, accent-ink words, --fs-sm); Backups and Change log: intro card `card accent hero` + ui.intro, all words kept.
- Measured after: lede 3 lines at 390 and 320 (the first sentence); first-view census Backups words 122 -> 82 (the empty-plan
  entry in tests/first-view.known.json said 130; now within the budget, so the entry was deleted as the census asked),
  Change log 95 -> 84. Pictures read: 7-backups-before/after, 7-backups-320dark-after, 7-backups-open-after.
- Walk (walk2.mjs 7, family): More -> rest shown, "Less", expanded true; Less -> hidden; reload: shut; Help and Back: shut; no
  page errors.
- Tests: uf-f1-look item 7; system/backups and system/audit module tests: 30 pass 0 fail (with uf-f1-look).

## Item 8 (j3-09, css part): not real at b6bfb65
- Reproduced the reviewer's walk (Will the money last?, Pat Lee: Retirement settings > spending 3350 > Save settings):
  8-save-notice-before.png: the green notice's top is at 96 px, the top bar ends at 56 px: wholly in sight, no bottom echo.
  core/app.js already brings a partly hidden save line to 12 px under the bar (its "j3-09" branch), and html already has
  `scroll-padding-top: calc(var(--topbar) + 12px)` (every scrollIntoView lands under the bar). A `.notice` scroll-margin
  would only add to that padding. Nothing built; no commit.

## Item 9 (p3-guess-line-under-own-value): our guess under an empty box only
- Reproduced (9-guess-own-before.png, renterDebt, Debts > Visa card): [29] "Our guess: the average rate on cards that charge
  interest. On the statement; type 22.9 for 22.9%."; [150] "Our guess: the month's interest plus 1% ... The minimum the
  lender asks for."
- Built: dom.js fillGuessHelp (span.help-guess + own help) and guessSay (hide the span while the box holds something; hide
  the whole line when there is no own help), wired in form() for every guessable box (input, change, reset) and in setGuess.
  textContent of the help unchanged (hidden, not removed); readValues/meta unchanged (no saved value moves).
- After (9-guess-own-after.png): [29] "On the statement; type 22.9 for 22.9%."; [150] "The minimum the lender asks for."
- Walk (walk2.mjs 9): emptied -> the guess line is back; typed 24.5 -> hidden; Save -> "Saved Visa card."; reload, reopen:
  [24.5] own help only; Dashboard and Back: no page errors.
- Tests: uf-f1-look item 9; ui-* + uf-f1-look 61 pass; module tests of the 19 pages whose views pass a guess or call
  setGuess: 1047 pass 0 fail.

## Item 10 (ue re-check, new problem): a removal's line belongs to its visit
- Reproduced (10-back-line-before.png, family + two contacts): Remove Kim Sample, Dashboard, Back: "Kim Sample removed. Undo".
- Cause found by tracing (the kit's notice() was called once only): core/app.js keepWays/putWaysBack (forms2 new problem 1)
  keeps every `.notice.ok` that holds a button with its history entry and re-inserts the same node on Back. A second path:
  pages that keep their `pending` note across visits (scenarios/compare) would draw it again.
- Built: dom.js removeWithUndo: `syncVisit()` (a counter raised when the page part of the address changes; on popstate, which
  Back fires first and the router draws on, and on hashchange; also at draw time), `notice()` returns an empty hidden
  `span.gone-line` on a later visit and marks the live line `data-visit-line`; a run of removals joins only within a visit.
  core/app.js (outside my file list, smallest additive change, listed in filesTouched): keepWays selects
  `.notice.ok:not([data-visit-line])`.
- After (10-back-line-after.png): Back shows no line; Kim stays removed. Walk (walk2.mjs 10): Remove -> line; Undo -> "Kim
  Sample is back."; Remove again -> line; Dashboard and Back -> no line, Kim removed; reload -> no line; no page errors.
- Tests: tests/uf-f1-visit.test.mjs (5; the kit loaded with a stand-in address bar; test 2 fails on b6bfb65's dom.js, run
  from a scratch copy), ue-e1-remove-undo, ub-b2-shell: 121 pass 0 fail.
- Follow-up (look.mjs after2, all sixteen pages): Backups' "More" box touched the sandbox notice under it (the button's
  -8 px bottom margin); `.intro` now keeps 8 px below and the button no negative bottom margin: touch 1 -> 0. Own commit.

## Round 2: for the lead
- Item 6: rows with two or more pills keep flowing after the title (Pay off debts' orders "chosen" + "least interest",
  Categorize's count + "suggested", Categories, Ledger, Debts with "expensive" + "needs details"). Those pages may choose one
  pill per row if they want the right-hand place.
- Item 7: other system pages with long intros (Help 6 lines, Assumptions 4, Methods 4) can adopt ui.intro(first, rest);
  this run did not shorten or fold other pages' words (as asked). Help and Methods are owner-reviewed pages: their lede
  split is the lead's call.
- Item 10: core/app.js was touched (one selector in keepWays: `.notice.ok:not([data-visit-line])`), outside this track's
  list, as the smallest additive change; the alternative (the kit removing its own line on leaving) fights place.js's
  "notices are removed only by a person's tap". Other one-tap lines with a button ("Put back my amounts") still come back
  on Back, as forms2 decided.
- No button an ask of the guide names was renamed or removed this round ("More"/"Less" are new, on Backups and Change log
  only).
- tests/first-view.known.json: "system/backups" entry deleted (its empty-plan words fell from 122 to 82, within the
  budget; the census asked to delete it). No count rose.

## Round 2: not done
- Item 8 (j3-09 css part): not real at b6bfb65 (see Item 8 above); nothing built.

## Round 2: checks (final)
- Required list (first-view*, first-view/*, more, modules, wording*, static-host, ui-*, uf-*, base-css*, ub-b2-shell,
  ue-e1-remove-undo) + module tests of overview/alerts, system/backups, system/audit, household/contacts: 706 tests, 694
  pass, 0 fail, 12 todo (claude-a's wording slips, pre-existing).
- Module tests of the 19 pages whose forms pass a guess or call setGuess: 1047 pass, 0 fail.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK (3169 files).
- look.mjs after2 (all 20 pages, 4 of them dark/320/Largest, Dashboard amounts hidden): no sideways scroll, no button under
  44 px, filled counts as round 1; touch counts equal round 1 except Backups 0 -> 1 (fixed by 6a21839, back to 0).
- WIDE list (tests/*invariance*, the 8 module tests beside invariance*.json, guide, glossary): 564 tests, 563 pass, 1 fail:
  tests/ud-d3-invariance.test.mjs "the words did change somewhere", the same as round 1 (it compares against the sibling
  checkout ../../base = b6bfb65, whose computes are byte-identical: no compute.js in `git diff b6bfb65`). No stored digest
  failed; no words-back helper needed. Guide asks: no named button renamed or removed.
- git diff --stat b6bfb65 has no compute.js.
