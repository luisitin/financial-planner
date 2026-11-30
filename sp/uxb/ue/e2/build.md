# e2 build log (claude-b): Your month's other pages lead with one sentence

Worktree e2/wt from 521adb8. Tools: e2/tools/lib.mjs, shots.mjs (before on 9789 from base, after on 9780 from wt).
Invariance: tests/ue-e2-invariance.{mjs,json,test.mjs}: compute() of all ten pages over 37 plans (fixtures, archetypes,
personas, family with bank lines, empty) against digests made from base 521adb8. Must pass after every item.

## Item 1 p2-bills-headline-shrinks (+ item 9 on Bills, + item 10's Bills empty state)
Reproduced: before shots cashflow-recurring-family-before.png ($5,426), cashflow-recurring-familyBank-before.png ($117).
Built: billsOf() (new export, compute untouched); headline/sentence/list in view. Family $4,768 both ways ($4,885 with bank).
Tests changed on purpose: recurring/module.test.mjs sentence test rewritten (new cases), hero words at "first view" and
"no bank lines" tests, "Biggest first" row (Rent typed instead of Oak Street found: counted once), found rows carry
"from your bank", the empty page's sentence; "one filled way on" -> outlined Import.
Checks: recurring module test 30/30; left-out, uc-c2, split-tags, explain, calendar, if-something-happens, subscriptions:
112 pass, 0 fail (2 TODO as before); ue-e2-month 1/1; invariance 1/1; check OK; leak-guard OK; first-view recurring: in budget.

## Item 2 p2-budget-suggestions-taps-lost
Reproduced on base (shots p2-budget-suggestions-taps-lost-before.png): 17 Use it, form open below. Built: hero start with
"Use all 17 as my budget" (filled, the only one), Undo on all and single; data-taps="repeat" on Use it.
Walk (tools/walk-budget.mjs, familyBank, 390): Use all -> 17 envelopes, green line + Undo; Undo -> back to the start; reload keeps it.
Five quick taps on one Use it at 300 ms: still 1 of 5. Reason: the page grows above the row after a save (green line, the
Envelopes card), so the next tap lands on a different control ("changed" in core/taps.js, not "repeat"): the guard is
right to refuse it, and core/taps.js is not mine. "Use all" is the fix; data-taps covers the row that does stay put.
Tests: budget module 81/81 unchanged; ue-e2-month item 2 (one change, every suggestion, words, one filled button, data-taps).

## Item 3 p2-paycheck-redesign
Before: p2-paycheck-redesign-before.png (2,341 px, W-4 notice first). After: p2-paycheck-redesign-after.png (family, 1,649 px),
p2-paycheck-redesign-after-sam-dark-320.png. First view: 147 words / 21 figures (was 360 / 30): known.json lowered.
Decision: the reviewer's "drop Use $243.91 on the Withholding check page" not done (the Withholding check page reads what it
writes; removing it is that page's change, for the lead): the button moved into "The whole pay stub".
Tests: paycheck module 23/23 (new S11 test), golden-paycheck, one-figure*, sweep-x3-invariance, wording-left, first-view*: 4761 pass 0 fail.

## Item 4 p2-spending-redesign
Before p2-spending-redesign-before.png (3,223 px). After p2-spending-redesign-after.png (1,387 px), -after-dark-320.png.
First view (node checker): 30 words / 0 figures on the worst plan (in budget). Month stays a select (chips: up to 13 months, kit has no "More" chip).
Tests changed on purpose: spending module (part lists add shops/biggest; "By category" -> "Where it went"), categories module #16 row words.
Checks: spending 43/43; left-out, search, split-tags, explain, monthly-review, categories 111/111; ue-e2-month 4/4.

## Item 5 p2-budget-percent-redesign + p2-count-as-want-silent
Before/after: p2-budget-percent-redesign-{before,after}.png (family). Sam: "71% ... $702 a month over the usual 50%".
First view 242 words / 30 figs (was 260/35): known.json lowered to 250/30.
Not done here: the split as chips (needs a form change; the select stays); unplaced money as its own grey part of Saved
(compute change, not allowed without an item saying so).
Tests changed on purpose: budget-percent module S11 (button words, month part, green line). Checks: budget-percent 34/34;
12 importer tests + first-view*: 462 pass 0 fail; ue-e2-month 5/5.

## Not done (room ran out after item 5; each is a whole item, none half-built)
- 6 Forecast (p2-forecast-first-view, p2-forecast-pay-twice, p2-forecast-chart-labels; alarm-on-nothing proof): not started.
  The uc-c3 tests that pin "Not enough to go on yet" (tests/uc-c3-empty-pages.test.mjs) are untouched and in the wide run.
- 7 Income statement (p2-income-statement-first-view): not started.
- 8 Budget first view without a bank file and "$55 over" (p2-budget-first-view, p2-budget-over-wording): not started
  (the bank-file case of the first view got its start in item 2).
- 9 p2-three-meanings-of-bills: done on Bills with item 1 (regular bills = must-pay bills + bank charges not on Expenses).
  Not checked across Subscriptions / Irregular expenses / Budget words.
- 10 Small ones: p2-empty-states-bank-first done for Bills only (item 1); recurring-fold-length, subscriptions-polish,
  sinking-add-handoff, shared-costs-title, fold-labels-and-statuses: not started.
- 11 Removals with Undo ("Not a bill" on Bills/Subscriptions still asks through window.confirm in recurring/view.js
  hideRow; shared-costs remove): not started.

## For the lead
- Expenses (batch uc's page) would say for one meaning of "bills" (item 9): its tile "Must-pay bills" is the figure Bills
  now leads with ($4,768 for the family); the fold "See or change each bill" holds spending too (Eating out): it could be
  "See or change each line" (the guide's ask and five pages name the current title, so it was left).
- Withholding check (taxes/withholding, not mine) should read Paycheck's estimate by itself (reviewer p2-paycheck-redesign);
  then Paycheck's "Use $243.91 on the Withholding check page" button (now inside "The whole pay stub") can go.
- DESIGN_LOG entries: e2/design-log.md (items 1-5).
- No guide ask names a button this track renamed ("Count as a want" -> "Not a must-pay bill" is not in any ask; checked
  modules/overview/guide/*.js).

## Wide run (end of work, before the wording fix commit)
node --test tests/*invariance*.test.mjs + module.test.mjs of ai/glossary, ai/notes, estate/legacy, investments/crypto,
overview/health-score, retirement/withdrawal-order, transactions/categories, transactions/rules + overview/guide +
ai/glossary: 563 tests, 562 pass, 1 fail (out/wide.txt).
The one fail: tests/ud-d3-invariance.test.mjs "the words did change somewhere". Not mine: its BASE is ../../base from the
worktree, i.e. e2/../base = uxb/ue/base, which is 521adb8 (after batch ud landed), so the d3 words are on both sides and
no difference is found. It compares only overview computes, none of which this track touches. With UD_D3_BASE pointing at
a c4e226f checkout it would be met. No words-back helper was needed: no stored digest failed for my words.
Wording sweep found one slip of mine ("health cover" on Paycheck): fixed in 1252f2b. After it: wording*, modules,
more, static-host, my five pages' tests and ue-e2-month: pass. check OK, leak-guard OK.
Walks: Budget (Use all, Undo, reload) in the browser; other items looked at by screenshot (390 light, 320 dark) for family,
family+bank, sam, blank. Not done: Largest text size and Hide amounts passes.
