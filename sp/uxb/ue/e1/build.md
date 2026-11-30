# e1 build log: Remove with Undo, everywhere

Worktree: uxb/ue/e1/wt (detached from 521adb8). Base copy for pictures: uxb/ue/base on port 9779. My ports 9770-9778.

## Done so far
1. Helper: core/ui/dom.js `removeWithUndo(store, mutate, name, { text, back })` (additive, one export) -> null | { name, text,
   back, undo, opts(set), notice(set) }. docs/CONVENTIONS.md: "Every Remove asks first" replaced by the new rule; ctx `ui` row
   lists undoable, removeWithUndo. Tests: tests/ue-e1-remove-undo.test.mjs (helper: 4 tests).
2. Transactions (9 pages): ledger, rules, categories (remove/hide, nest, merge), categorize (one payee, File all; green line
   where the row stood, says the rule), import (Past imports Undo), statements, duplicates (one, all), transfers (one, all),
   reconcile. Generic drive in tests/ue-e1-remove-undo.test.mjs: no pop-up, plan changed, green line, Undo -> plan deep-equal.

## Decisions
- One helper returning the line's pieces, so pages that keep `pending` as a string, an array (import) or an object all use it.
- A green line with an Undo has no timer (stays until the next draw); lines without one keep their 4-5 s.
- Real chain names: the reviewer's "Kroger Dayton" is not used in my words; examples use the fixture shop "Corner Market".
- Import's per-file button keeps its label "Undo" (other words point at "Undo it under Past imports"); its green line's
  button is the kit's Undo.
- Categories: the nest question's explanation moves into the green line ("Groceries is now inside Eating out. Pages that add up
  ..."); a merge needs no extra words (the line above "Combine them" already says what moves before the tap).

## Tests whose pinned words/behaviour were changed on purpose
- modules/transactions/categories/module.test.mjs: tests 5, 14, 15, 17, 18, 19, 31 asked for window.confirm questions; now
  they assert no question and the same facts in the green line (with " Undo" at the end of the notice text).
- modules/transactions/duplicates/module.test.mjs (item 58), modules/transactions/transfers/module.test.mjs (gap #24 F4): the
  green line now ends with its Undo button's word.

## Checks
- transactions module tests + ue-e1 + ui-undo: 266 pass, 0 fail.
- npm run -s check: OK. leak-guard --worktree: OK.

## Not done yet / for the lead
(see below as the work goes)

## Update (end of run)
### Commits (oldest first)
144a11b helper + Transactions; db2c134 Insurance+Goals; 8746264 Investments; 263056c Household; 0734f4b Estate; 70dfe68 Career;
4ca598c Retirement; f1d2fbc Scenarios+Taxes+AI sorter; df6a126 System (+ the track test over every group).

### What changed, per group (words in design.md and design-log.md)
- All 43 listed pages: no ui.confirm for taking one thing out or for a bulk/one-tap write; green line with the kit's Undo.
- Kept confirms (an Undo cannot put the plan back): Settings erase-from-this-phone and restore-from-file, Backups "Put this copy back".
- p13-erase-copy: "Erase my plan from this phone" under "Start over", apart from Download; plainer question; first view 214 -> 213 words.
- p11-categorize-no-undo: "Filed under X: N transactions from P. Every P from now on goes there too." where the row stood; Undo takes back rule too.

### Checks (exact)
- tests/ue-e1-remove-undo.test.mjs: helper 4 tests + 27 driven pages (remove/bulk -> no pop-up, plan changed, green line, Undo -> plan deep-equal) + 43 static (no confirm except backups 1, settings 2). Pass.
- Module tests of every changed module (33 files): 744+ pass; the 9 that pinned questions were changed on purpose (below); then 0 fail.
- Required list (first-view*, first-view/*, more, modules, wording*, static-host) + importers of changed views: 836 pass, 1 fail (system/settings first view) -> fixed (no fold; words lowered) -> settings + first-view shards + look + ue-e1: 294 pass, 0 fail.
- npm run -s check: OK. leak-guard --worktree: OK. git diff 521adb8 -- '*compute.js': empty (no figure can move).
- WIDE list (38 files: tests/*invariance*, module tests of folders with invariance*.json, overview/guide, ai/glossary): 561 pass, 1 fail:
  tests/ud-d3-invariance.test.mjs "the words did change somewhere": it compares against ../../base, which from this worktree is uxb/ue/base =
  521adb8, already holding d3's words, so its last assertion (that d3 changed words) cannot hold here. Every figure assertion in it passed.
  Not caused by this track (no compute.js touched); no words-back helper needed (no stored digest failed).
- Browser (kit, 390 px, touch, sandbox): before on base 9779 — every Remove raised the native dialog (texts logged: "Remove Ana's term life?",
  "Remove the goal Replace Bo's car?", "Remove this lot of VTI (200 shares, bought 3/10/2021)? ...", ...), no Undo. After on 9770: 10 walks
  (ledger, categorize, policies, goals, tax lots, calendar, digital, offers, pensions, capital gains): no dialog, green line, Undo tapped after
  1 s, "... is back." Dark (policies, goals, settings) and 320 px (categorize, tax lots) re-walked: same. Shots: shots/*-before-*.png,
  *-after-*-removed.png / -undone.png, sys-settings-after-open.png.
- Shared piece: core/ui/dom.js gained one export only; no other page calls it, so no other page's look changed.

### Tests whose pinned words/behaviour changed on purpose
categories (7 tests), duplicates item 58, transfers gap #24 (x2), business "Use these on the page", equity S11 deferred remove, kids-money
(2 page tests), crypto (sale remove S11; staking remove), monte-carlo #35 Keep, withdrawal-order x2 Use this mix, goal-seek o2 Use age N:
each asked for the pop-up; now each asserts no question, the same facts in the green line, and the Undo.

## Not done
- "Where the row stood": only Categorize draws the line in the list where the payee was; the others draw it where the page already drew its
  confirmation (top of the list or form card); the kit's notice brings itself into view, so the Undo is on screen.
- Not driven in the generic test (covered by their module tests or the static check only): legacy, annuities, hsa-fsa, scenarios/compare,
  diagnostics, ai/categorizer, people, kids-money, business, equity, crypto, monte-carlo, withdrawal-order, goal-seek, statements' second path.
- Browser: Largest text size and amounts hidden not walked; scenarios/household other pages not walked; one walk per group done instead.
- Twelve-other-pages look check for the shared piece: not needed (additive export, unused elsewhere), not done.

## For the lead
- docs/DESIGN_LOG.md: two entries in design-log.md (Remove with Undo everywhere; Erase apart from Download). AGENTS.md design rules could add:
  "A removal never asks through the browser's pop-up: ui.removeWithUndo."
- cashflow/expenses/short-form.js removeWithUndo(ui, store, list, id) can become ui.removeWithUndo (track e2/e3 own those files).
- claude-a's goals/travel still calls ui.confirm for Remove trip (p5-remove-native-confirm): same one-line change to ui.removeWithUndo.
- No guide ask named a button I renamed ("Erase the copy on this device" appears in no ask). Old words remain in comments of other files
  (core/look.js, core/ui/more.js, settings looks/show/talk.js, ledger writer.js, docs/DATA_MODEL.md): they name the old button; harmless,
  worth a rename sweep to "Erase my plan from this phone".
- tests/ud-d3-invariance.test.mjs fails "the words did change somewhere" whenever ../../base is a checkout after d3: give it UD_D3_BASE.
