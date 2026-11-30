# ud/d1 build log (claude-b)

Worktree: uxb/ud/d1/wt from c4e226f. Ports: 9741/9742 (after), 9749 (base copy). Scripts in uxb/ud/d1/s (wayon.mjs, shots.mjs).

## Items 1-3: the way on (commit eae7817)
- Reproduced on base: wayon-before (s/wayon-before.json): every page of 22, four households, ends "Continue your plan: step 2 of 8 ›
  Your month" (family), "Continue your plan: Set your first goal ›" (patLee), "Continue your plan: Enter what goes out ›"
  (samMidSetup), "Set up my plan ›" (empty). shots/1-*-before.png.
- p1-28 was already fixed at base (frame.js sameWay): empty Monthly check-in and Health score draw no row beside their own filled
  "Set up my plan ›". Kept; extended with `hideIf` for a chain row on an empty plan.
- Built: guide/compute.js topicNext, canShow, importNext, RESTING, continueFor(topic) + pathWay; frame.js topicOf(ctx); row's
  aria-label "Next page" for a topic link.
- Decisions:
  - The name in the row is the page's own title (as the menu says it): "Next in Investments: Allocation ›", not "How your money is
    split": renaming titles belongs to the pages' owners; one name everywhere.
  - The topic is the page's own folder; Debts (balance/liabilities, listed also under Debt by `also`) chains in Own and owe.
  - Resting pages (Dashboard, Your plan, Get started, Set up my plan, Quick answers, Step by step) are never a next page.
  - While the path's FIRST step (questions / basics) is under way, the topic's last page keeps the Dashboard's own words
    ("Continue your plan: Set your first goal ›"): rule N4/N5 of 2026-11-11 (the first step said one way everywhere; pinned by
    dashboard/module.test.mjs). Only the step case says "Back to your plan: <name> ›".
  - The page that is the path's next step keeps "This is step 2 of 8 of your plan ›" (it is a step) and the line "You are on the
    next step of your plan: ..." (decided 2026-11-26), before any chain.
  - Empty plan: only the very next page, and only when it can show something (canShow: no list among its needs, or one list holds
    something); never a jump over pages waiting for data (a first try that skipped forward sent Holdings to "Stocks by age" and
    Expenses to "Budget (50/30/20)": dropped).
- Changed tests on purpose: guide/module.test.mjs "barFor, continue": "Continue your plan: step N of M ›" -> "Back to your plan:
  <next step's name> ›"; "See your plan ›" -> "Back to your plan ›" (the page has no topic in that test, so it is a topic's end).
- Checks: node --test tests/ud-d1-way-on.test.mjs guide, dashboard, monthly-review, plan, quick, setup, start module tests,
  ub-b2-shell, followups-path, one-answer, ways-back: all pass. npm run -s check OK. leak-guard OK.

### Table: page -> row (after), 390 px, four households (s/wayon-after.txt; no page has two rows, none links to itself, none says
"step N of M" off a step: checked by script)
| page | new phone (empty) | samMidSetup | family | patLee |
|---|---|---|---|---|
| investments/holdings | Set up my plan › | Next in Investments: Allocation › | Next in Investments: Allocation › | same |
| investments/allocation | Set up my plan › | Next in Investments: Rebalance › | same | same |
| investments/crypto | Set up my plan › | Continue your plan: Enter what goes out ›* | Back to your plan: Your month › | Continue your plan: Set your first goal › |
| retirement/annuities | Set up my plan › | Next in Retirement: How much to take out › | same | same |
| retirement/monte-carlo | Set up my plan › | Next in Retirement: If history repeated › | same | same |
| retirement/early-access | Set up my plan › | (topic end, as crypto) | Back to your plan: Your month › | Continue your plan: Set your first goal › |
| taxes/brackets | Set up my plan › | Next in Taxes: State › | same | same |
| taxes/hsa-fsa | Set up my plan › | (topic end) | Back to your plan: Your month › | (topic end) |
| transactions/import | Set up my plan › | Next in Transactions: Categorize › | same (nothing waiting) | same |
| transactions/rules | Set up my plan › | Next in Transactions: Categories › | same | same |
| reports/plan-summary | Set up my plan › | Next in Reports: Financial statements › | same | same |
| reports/if-something-happens | Set up my plan › | (topic end) | Back to your plan: Your month › | (topic end) |
| ai/glossary | Set up my plan › | Next in Helpers: Voice notes › | same | same |
| system/settings | Next in System: Assumptions › | same | same | same |
| system/help | Next in System: How we work out the answers › | same | same | same |
| system/methods | Set up my plan › | (topic end) | Back to your plan: Your month › | (topic end) |
| goals/goals | Set up my plan › | Next in Goals: Emergency fund › | same | line: You are on the next step of your plan: set your first goal. |
| career/salary | Set up my plan › | Next in Career and income: Equity compensation › | same | same |
| overview/monthly-review | (none: own filled Set up my plan) | (topic end) | Back to your plan: Your month › | (topic end) |
| overview/health-score | (none: own filled Set up my plan) | Next in Overview: Life timeline › | same | same |
| debt/mortgage | Set up my plan › | Next in Debt: Credit cards › | same | same |
| cashflow/expenses | Set up my plan › | line: You are on the next step... | This is step 2 of 8 of your plan › | Next in Cash flow and budget: Income statement › |
(*samMidSetup and patLee are still on the path's first step (the basics): at a topic's end the row keeps the Dashboard's own words.)

## Item 5: b2-N1 (commit fa9b6dd)
- Reproduced on base (s/moved.mjs, typed-in family st29): Debts, Store card rate 29.9 -> 9.9 -> 24: ledger moves 70 -> 40 -> 60,
  green line only "Saved Store card. The payment is our guess for now...". shots/5-before.png.
- Built: core/shell-words.js ledgerMoves + mergeMoves; core/app.js keeps the ledger before each update and adds moves when a settle
  ran (an update; a plan put back or another tab's save says nothing). docs/CONVENTIONS.md sentence changed (it said these pages
  stay silent). After: "... Our guess for credit card payment went from $70 a month to $40 a month." then "$40 ... to $60".
  shots/5-after.png. Expenses/Income adds still say nothing extra (their own guesses are new rows, not moves).

## Item 6: b2-P14 (commit 693e8c6)
- Reproduced: All pages Debt card starts at Pay off debts; Help's Debt fold "8 pages" without Debts (s/p14.mjs, shots/6-*-before).
- Built: Help directory() reads `also`; All pages draws the name row first in the Debt card while no word is typed (not in phase
  or soon filters); head line "158 pages, by topic." First view (qa/first-view-node): overview/pages 3966/4 before and after;
  system/help 309/0 (plan), 304/0 (empty) before and after.

## Item 7 (commit 4e791d7)
- P15: before Ruth 320 Largest top bar "The yearly amount the law requires" 2 lines (38 px, in a 56 px bar) and 2 lines at 390;
  after "Required withdrawals": 1 line at 390, 2 short lines at 320 Largest (shots/7-p15-*). The old phrase stays a search phrase.
- G3: menu "emergency"/"job" before: two rows "Emergency fund"; after "Emergency fund · how long it lasts" / "· your goal"
  (390 and 320 Largest; shots/7-g3-*).
- p4-notsaved-no-save: Mortgage "Extra each month" 300, reload: before "Not saved yet. Undo my typing", after "Still here from last
  time. Clear it"; Clear it empties the box; Refinance compare form the same; Income's add form (saves) keeps "Not saved yet. Undo
  my typing" (s/p4ns.mjs, s/p4ns2.mjs; shots/7-notsaved-*).

## Invariance (commit 12b4757)
- tests/ud-d1-invariance.test.mjs: digests written from the base checkout (UD_ROOT=base PRINT=1), 52 households: guide compute,
  pathSummary, nextAfter for every step, barFor on step pages and from Your plan, resultOrder, Help compute and directory (topics
  without `also`): identical. The renamed step is read back to its old name before hashing.

## Walks (after)
- Holdings (family, amounts hidden) -> tap "Next in Investments: Allocation ›" -> Allocation ("Next in Investments: Rebalance ›") ->
  Back -> Holdings. Import with 12 lines waiting: "Next: sort the 12 waiting ›" -> Categorize "12 to file".
- Debts save, reload, Back: s/moved.mjs. Mortgage type, reload, Clear it: s/p4ns.mjs.
- Shared pieces (frame.js, app.js, place.js): 22 pages x 4 households row table above; screenshots 390 light of 12 pages
  (shots/sh-*, 1-*, 2-*, 3-*), dark/320/Largest for Annuities (320 dark), Holdings (320 Largest), Methods (320 dark), Health score
  (320 Largest, empty: no row beside its own Set up my plan), amounts hidden on Holdings. Nothing else disturbed.

## Checks
- node --test (concurrency 2): tests/ud-d1-way-on.test.mjs (14), tests/ud-d1-invariance.test.mjs, guide, dashboard,
  monthly-review, plan, quick, setup, start, help, pages, refinance, notes module tests, ub-b2-shell, place, search-words,
  store-settle, ui-form-guess, wording-left, user-view, look, followups-path, one-answer, ways-back: all pass.
- tests/first-view/*.test.mjs, more, modules, wording*, static-host: 435 pass, 0 fail (the "todo" lines are claude-a's).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.

## Decisions (beyond those under items 1-3)
- Step name "Required withdrawals": the page's own title; the spec's plain word for RMD.
- Twin words are typed once in core/search.js TWINS from the two pages' purposes; any other pair would show its topic's name.
- "Still here from last time." decided by the buttons: a form saves when its own submit's words match SAVES; a box in no form when
  a button of its card does.
- CONVENTIONS.md, modules/overview/plan/README.md (the row name in its table) touched: smallest edits, listed in filesTouched.

## For the lead
- design-log.md beside this file: four entries for docs/DESIGN_LOG.md.
- No button renamed: modules/overview/guide/module.test.mjs (asks naming buttons) passes.

## Not done
- "Next in Investments: How your money is split ›" as the task's example worded it: the row uses each page's own title
  ("Allocation"); retitling pages belongs to their owners (manifests). The chain will follow any new title by itself.
- The Debt topic's `also` page (Debts) chains inside its own folder (Own and owe), not inside Debt.

## Fix round 2026-11-30 (fix.md has the per-finding list)

Corrections to the notes above: the empty-plan chain (canShow, hideIf) is gone (d1-P9); the row names pages by WAY_NAMES, not always the title; Debts walks in Debt; the first step's topic end says "Back to your plan: ..."; "Required withdrawals" is one line at 390 px usual text and two short lines at 320 px Largest (the build's "one line at 320 px Largest" did not hold: d1-P11); the invariance digests are written from 521adb8 (the base copy), not c4e226f.

### Table: page -> row (compute, 2026-11-11 plans; fx/table.mjs; the browser sweeps below agree)
| page | new phone | samMidSetup | family | patLee |
|---|---|---|---|---|
| investments/holdings | Set up my plan › | Next in Investments: How your money is split › | Next in Investments: How your money is split › | Next in Investments: How your money is split › |
| investments/allocation | Set up my plan › | Next in Investments: Getting back to your mix › | Next in Investments: Getting back to your mix › | Next in Investments: Getting back to your mix › |
| investments/crypto | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| retirement/annuities | Set up my plan › | Next in Retirement: How much to take out › | Next in Retirement: How much to take out › | Next in Retirement: How much to take out › |
| retirement/medicare | Set up my plan › | Next in Retirement: Cash, bonds, stocks in turn › | Next in Retirement: Cash, bonds, stocks in turn › | Next in Retirement: Cash, bonds, stocks in turn › |
| retirement/early-access | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| taxes/brackets | Set up my plan › | Next in Taxes: State › | Next in Taxes: State › | Next in Taxes: State › |
| taxes/hsa-fsa | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| transactions/import | Set up my plan › | Next in Transactions: Categorize › | Next in Transactions: Categorize › | Next in Transactions: Categorize › |
| transactions/rules | Set up my plan › | Next in Transactions: Categories › | Next in Transactions: Categories › | Next in Transactions: Categories › |
| reports/plan-summary | Set up my plan › | Next in Reports: Financial statements › | Next in Reports: Financial statements › | Next in Reports: Financial statements › |
| reports/if-something-happens | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| ai/glossary | Set up my plan › | Next in Helpers: Voice notes › | Next in Helpers: Voice notes › | Next in Helpers: Voice notes › |
| system/settings | Set up my plan › | Next in System: Assumptions › | Next in System: Assumptions › | Next in System: Assumptions › |
| system/help | Set up my plan › | Next in System: How we work out the answers › | Next in System: How we work out the answers › | Next in System: How we work out the answers › |
| system/methods | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| goals/goals | Set up my plan › | Next in Goals: Emergency fund › | Next in Goals: Emergency fund › | Continue your plan: Set your first goal › [line] |
| career/salary | Set up my plan › | Next: Stock from work › | Next: Stock from work › | Next: Stock from work › |
| overview/pages | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| overview/health-score | Set up my plan › | Next in Overview: Life timeline › | Next in Overview: Life timeline › | Next in Overview: Life timeline › |
| balance/liabilities | Set up my plan › | Next in Debt: Pay off debts › | Next in Debt: Pay off debts › | Next in Debt: Pay off debts › |
| debt/mortgage | Set up my plan › | Next in Debt: Credit cards › | Next in Debt: Credit cards › | Next in Debt: Credit cards › |
| debt/consolidation | Set up my plan › | Back to your plan: Enter what goes out › | Back to your plan: Your month › | Back to your plan: Set your first goal › |
| cashflow/expenses | Set up my plan › | Continue your plan: Enter what goes out › [line] | This is step 2 of 8 of your plan › | Next: Income statement › |
