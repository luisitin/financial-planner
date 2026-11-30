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

# Second run (2026-11-30, worktree moved onto 6a1ff21 by the lead; base copy at 6a1ff21)
Asked to build items 6, 7, 8 only. New test file for them: tests/ue-e2-month-b.test.mjs.

## Item 6 Forecast (p2-forecast-first-view, p2-forecast-pay-twice, p2-forecast-chart-labels) -- commit 95c5b0e
Reproduced on base (p2-forecast-first-view-before.png, familyBank 390): H1 "Cash-flow forecast", two selects, "NoDec" labels,
the lowest label across the line, Payroll Deposit and Ana's salary on 12/13 and 12/27 unremarked, "Right column:" footnote.
Built (view.js only): forecastWords/dayWords H1+lede; chips under the chart (accounts only when >1); footnote + the two
buttons in part kind "how"; "On the right: what is left after that day."; payTwice/twiceWords amber notice with "Check it on
Bills" and the row marks "maybe the same pay as Ana's salary"; month labels >= 30 units apart; lowLabel clamps; halo.
Decision: pay twice is said, not removed: counting it once would move the forecast's figures, which the item does not ask;
the person settles it with "Not regular" on Bills (an existing action).
After: p2-forecast-first-view-after.png (2,334 px), -after-dark-320.png (ruth). First view 211 -> 140 words, boxes 2 -> 0:
known.json lowered (220/26/2 -> 140/26/0).
alarm-on-nothing: tests/uc-c3-empty-pages.test.mjs passes (thin forecast unchanged); its two "^Cash-flow forecast The lowest
point" patterns changed on purpose to "^No shortfall in the next 90 days\. Your lowest day is ".
Checks: ue-e2-month-b 3/3, uc-c3 + forecast module + ue-e2-invariance: 93 pass 0 fail (before the fix of one test line);
check OK; leak-guard OK.

## Item 7 p2-income-statement-first-view -- commit 2cbf366
Reproduced on base (p2-income-statement-first-view-before.png, familyBank): four tiles and no sentence; "-$6,827" red and
"-$3,381" black; red bars for money out; "2 unfiled".
Built (view.js only): hero statementWords; the four tiles in part "figures" (shut); gapWords sentences without signs (the
right-hand signed figure is gone); bars accent / grey (red only when the month ends short); "kept $X" / "short $X";
"N not sorted". The reviewer's "link to Categorize" on the pill: not done (the row already opens the month's transactions).
New test S11 in income-statement/module.test.mjs (the first-view checker asks every page that uses the part helper for one).
After: p2-income-statement-first-view-after.png, -after-dark-320.png (renterBank). First view (node checker, no-bank plan): 68/5,
unchanged (the empty state is untouched); known.json has no entry for it.
Checks: income-statement module 23/23, ue-e2-month-b 4/4, ue-e2-invariance pass; check OK; leak-guard OK.

## Item 8 p2-budget-first-view (no bank file) + p2-budget-over-wording -- commit fdfd318
Reproduced on base: p2-budget-first-view-before.png (family, no bank: "Budget" + 33 + 20 words, a second card saying it
again); p2-budget-over-wording-before.png (familyOver = familyBank + 3 envelopes, tools/shots2.mjs: "-$312 left" + amber
"over" pill + red bar, "Uncategorized $129 so far" with no action, "Spending fast" note with no fast row).
Built (view.js only): expHero branch (exactly when the old else-branch had Expenses to start from and no other headline):
H1 EXP_HEAD, lede expLede, the spare line, filled "Use these as my budget", outlined "Import a bank file instead", EXP_ENVELOPE;
rows in "What becomes your budget". leftWords ("$312 over"), no "over" pill; "Not sorted yet" + "Sort it ›"
(#/transactions/categorize); the fast note only with a fast row. A "null" printed in the hero on the first try (a null
spread into a native append) was caught in the screenshot and fixed (.filter(Boolean)) before the commit.
Not done: the month as chips with a bank file (that half of p2-budget-first-view was not in this run's ask); the guide's ask
for this page names "Add envelope" (still drawn) -- no guide words touched.
Tests changed on purpose (budget/module.test.mjs): #16 (no bank file: the hero words instead of "Spending against each
envelope shows once a bank file is in."), #31 and #33 (the over row reads "Pets $170 of $160 $10 over", no pill; shown[0]
"Pets"), #78 ("Eating out $140 of $100 $40 over").
After: p2-budget-first-view-after.png (1,405 px, was 1,487), -after-dark-320.png (renterDebt), p2-budget-over-wording-after.png.
First view (node checker): 166 -> 136 words, 10 figures (no known.json entry).
Walk (tools/walk-run2.mjs, family 390): Use these as my budget -> "12 envelopes added from your expenses..." green line, 12
envelopes; reload keeps "Your 12 envelopes hold $5,826 a month."; Forecast: 30 days chip, Chase checking chip ("You run short
on Sunday, December 6." for that account alone, compute's own answer), How this is worked out opens, reload -> 90 days.
Checks: budget module 81/81; ue-e2-month-b 6/6; ue-e2-month 5/5; ue-e2-invariance pass; check OK; leak-guard OK.

## Second run: checks at the end (out/run2-named.txt, out/run2-wide.txt)
Named list (forecast, income-statement, budget module tests; uc-c3; ue-e2-month, ue-e2-month-b, ue-e2-invariance;
first-view/*; modules; more; static-host; wording*): 652 tests, 639 pass, 1 fail, 12 todo (claude-a's wording slips, as before).
The one fail was mine: first-view/1 refuses a zero count in tests/first-view.known.json ("boxes": 0 for forecast). Fixed in
3f947cb (forecast keeps only "figs": 26; its words 140 and boxes 0 are inside the answer budget). After it first-view/*:
183 pass 0 fail.
Wide list (tests/*invariance*.test.mjs + guide + glossary + the module tests beside every invariance.json): 564 tests, 563 pass,
1 fail: tests/ud-d3-invariance.test.mjs "the words did change somewhere" -- the known one the lead named (its ../../base is
the newer base here). No stored digest failed; no words-back helper needed. The guide test passed (no button an ask names was
renamed: Budget's ask names "Add envelope", still drawn).
npm run -s check: OK. leak-guard --worktree: OK. No compute.js changed this run (the only compute.js in the diff from 6a1ff21
is recurring's billsOf from run 1, a new export).

## Not done (left for the next run)
- 8, second half: Budget's month as chips with a bank file (the select stays); the reviewer's "Sort them" link on Income
  statement's pill (the month row already opens its transactions).
- 9 (beyond Bills), 10 (recurring-fold-length, subscriptions-polish, sinking-add-handoff, shared-costs-title,
  fold-labels-and-statuses; empty-states-bank-first beyond Bills), 11 (Removals with Undo on recurring and shared-costs):
  not started, as before.
- Not looked at this run: the Largest text size and Hide amounts passes.

## For the lead (second run)
- DESIGN_LOG entries for items 6, 7, 8: e2/design-log.md (the last three entries).
- Forecast's pay-twice line says the figure stays until the person answers; counting it once automatically would be a
  compute change (cashflow/forecast PAY_BAND pairing): a later item could ask for it.

# Third run (2026-11-30): items 9 (beyond Bills), 10, 11, then Largest text and Hide amounts
Tools: e2/tools/shots3.mjs (name=route@household@opts@taps; opts dark,small,largest,hide), tools/commit.sh.

## Item 9 p2-three-meanings-of-bills (Irregular expenses, Budget) -- commit 98b09b8
Before: p2-three-meanings-of-bills-before.png (family: "Tap a bill that comes yearly ..."); after: -after.png, -after-dark-320.png (ruth).
Built (words only, view.js): sinking-funds costs not bills (3 lines + the form's button "Change it on Expenses"); Budget
"On your Expenses page, with no envelope", "Add what you spend", "In your envelopes, not counting must-pay bills", the
link "What do my once-a-year costs need each month?". Subscriptions: no screen word calls a subscription a bill (nothing to do).
Tests changed on purpose: budget/module.test.mjs (link line 547, card words 975, "Add what you spend" 1172);
sinking-funds/module.test.mjs (259, 371, 455). Checks: budget + sinking-funds + ue-e2-invariance: 116 pass 0 fail.

## Item 10a p2-recurring-fold-length -- see commit "Bills: the bank fold holds only what needs a decision"
Before: p2-recurring-fold-length-before.png (fold open: 3,208 px page). After: -after.png (2,276 px page; the fold ~650 px),
-how-after.png, -after-dark-320.png (renterBank). Fold title "Found in your bank files"; typed lists out; "Not regular" for
all; How (bank) three sentences. Tests changed on purpose: recurring/module.test.mjs (Not a bill -> Not regular, fold label).
Checks: recurring 30/30; explain, calendar, split-tags, uc-c2, subscriptions, ue-e2-month, invariance: 94 pass 0 fail (2 TODO as before).

## Item 10b+10c p2-empty-states-bank-first (Subscriptions, Budget word) + p2-subscriptions-polish -- commit "Subscriptions answers ..."
Before: p2-subscriptions-polish-before.png, p2-empty-states-bank-first-before.png (blank Subscriptions). After: -after.png both,
p2-subscriptions-polish-after-dark-320.png (renterBank: first try wrapped "Not a subscription" in two lines at 320 px: the
yearly figure moved over "a year" and the button got nowrap; re-shot fine).
Empty states of Forecast, Spending, Income statement: typing-first already (run 2 / batch uc); Irregular expenses: item 10d.
New test file tests/ue-e2-month-c.test.mjs (2 tests). Tests changed on purpose: subscriptions/module.test.mjs (empty page
ends "Type a subscription Import a bank file"), budget/module.test.mjs (ENVELOPE_INTRO "from your bank files").
Checks: subscriptions 14 pass (2 TODO as before), budget 81/81, ue-e2-month-c 2/2.
- Follow-up commit: the empty Forecast / Where the money goes / Income statement say "what your bank shows" (no 'transactions'); their buttons stay (those pages need a bank file; Forecast's filled one is Add an account). forecast, spending, income-statement, uc-c3: 155 pass 0 fail.

## Item 10d p2-sinking-add-handoff -- commit "Irregular expenses: add a cost in place"
Before: p2-sinking-add-handoff-before.png (blank: one filled hand-off to Expenses). After: -after.png, -after-dark-320.png.
Walk (tools/walk-run3.mjs sinking, blank, 390): typed Car insurance / 1200 / Every three months / Jan 15 2027 -> Add it ->
"Set aside $400 a month", green line "Added Car insurance: $1,200 every three months, $400 a month to set aside." + Undo;
Undo -> back to the empty page; reload keeps it empty; no page errors. (The walk's first try typed the date as ISO into the
phone's date box and got a nonsense year: a walk artefact, typed as 01152027 the second time.)
Test: tests/ue-e2-month-c.test.mjs (10d). sinking-funds module 34/34, ue-e2-month-c 3/3.

## Item 10e p2-shared-costs-title -- commit "Sharing costs: a title for every household ..."
Before: p2-shared-costs-title-before.png (sam), -family-before.png. After: -after.png (sam), -family-after.png (320 dark).
module.js title "Sharing costs"; catalog row; registry regenerated (no change: titles are read from module.js); README title.
compute.js's not-ready head "Sharing costs as a couple" left (a compute output). Tests changed on purpose: shared-costs
module.test.mjs (statuses "what each keeps", "none yet" x3). shared-costs 48/48; ue-e2-month-c 4/4; check OK.

## Item 10f p2-fold-labels-and-statuses -- commit "Budget: How I budget; Irregular expenses: a label over the column"
Before: p2-fold-labels-and-statuses-before.png (budget familyBank), p2-three-meanings-of-bills-before.png ("Right column").
After: p2-fold-labels-and-statuses-after.png (after Use all 17: "How I budget"), p2-fold-labels-sinking-after.png.
Paycheck statuses were already "N set by you" (run 1); Forecast's "Right column" already gone (run 2). Budget's How status
"from your plan" / "from envelopes" kept (it says where the sum comes from, like "5 steps").
Tests changed on purpose: budget/module.test.mjs 946 ("How I budget"), sinking-funds/module.test.mjs (RIGHT -> the label).
budget 81/81, sinking-funds + ue-e2-month-c 44/44.

## Item 11 Removals with Undo -- commit "Your month's removals act at once ..."
Before: base asks through window.confirm (no picture: the browser's own dialog; see recurring/view.js hideRow at 6a1ff21 and
shared-costs/view.js remove/settle). After: removals-undo-after.png (Subscriptions, familyBank: green line + Undo).
Walk (tools/walk-run3.mjs remove): Not a subscription on Ironworks Gym -> "$768 a year", green line "Ironworks Gym taken off
this list and off Bills and regular payments. Your bank lines stay as they are." + Undo; Undo -> "$1,236", "Ironworks Gym
is back on the list."; no page errors. Other pop-ups on my pages: none left (grep confirm( in my ten views: none).
Tests changed on purpose: recurring module (the green line words), shared-costs module (Remove/settle ask nothing).
New: ue-e2-month-c item 11. recurring + subscriptions + shared-costs: 92 pass 0 fail; month-c 11/11.

## Look pass: Largest text and Hide amounts over Bills, Budget, Paycheck, Where the money goes, Budget (50/30/20)
Shots shots/look-largest-{recurring,budget,paycheck,spending,bp}.png (?look=largest, familyBank/family, 390) and
look-hide-*.png (?look=hide). None scrolls sideways (shots3 checks scrollWidth). Hidden: no "$" figure leaks in any of the
five (grep of the page text). Read: largest Budget (fine: rows wrap, buttons stay 44 px), hide Paycheck, hide Budget (50/30/20).
Repaired: Paycheck's "Of every $100 of pay: $18 goes in tax ..." read "Of every $••• of pay: $••• ..." hidden: now percents
("Of your pay, 18% goes in tax, 7% into savings, and 75% reaches your account."), commit "Paycheck: the shares of pay as
percents" (ue-e2-month-c test; paycheck module + golden-paycheck 4525 pass 0 fail). Nothing else needed repair.
Noted, not changed (not asked): Budget's "Spent so far ... stop on 11/23/2026" date in numbers (core fmt.date).

## For the lead (third run)
- DESIGN_LOG entries for items 9, 10 (recurring fold, subscriptions + typing first, sinking add, shared-costs title, fold
  labels), 11 and the Paycheck shares: e2/design-log.md (the last seven entries).
- Expenses (batch uc, not mine), one meaning of "bills" (item 9): its fold "See or change each bill" lists every line of
  spending (Eating out too); "See or change each line" or "See or change what you spend" would keep "bill" for must-pay and
  regular bills. The guide's journeys.js / frame.js name that fold ("See or change each bill"): change them with it.
- Renamed buttons: Bills' "Not a bill" -> "Not regular" (one word for bills and pay; Forecast's pay-twice line already named
  "Not regular"); Bills' fold "See or change each bill" -> "Found in your bank files" (Bills' own fold, not Expenses'); Budget's
  part "Set my own numbers" -> "How I budget". No guide ask names any of these on these pages (grep of modules/overview/guide).
- Page title "Sharing costs as a couple" -> "Sharing costs" (module.js + catalog row). compute.js's not-ready head still says
  "Sharing costs as a couple" (a compute output; left as it is).
- Expenses has no ?add= preset; Irregular expenses now adds in place, so none is needed.

## Third run: checks at the end (out/run3-named.txt, out/run3-wide.txt)
Named list (my ten pages' module tests, explain, calendar, split-tags, uc-c2, uc-c3, ue-e2-*, first-view*, first-view/*,
more, modules, wording*, static-host): 966 tests, 951 pass, 1 fail, 14 todo. The fail was mine: tests/wording-left.test.mjs
n05 read Subscriptions' source for "} a year`"; words moved on purpose -> test updated (commit f7b7bb0). wording-left: 21/21.
Wide list (tests/*invariance*.test.mjs + overview/guide + the module tests beside every modules/*/*/invariance*.json, glossary
among them): 564 tests, 562 pass, 2 fail:
 - tests/ud-d3-invariance.test.mjs "the words did change somewhere": the known one the lead named (base copy is newer).
 - tests/ud-d1-invariance.test.mjs: Help's directory digest moved because the page title "Sharing costs as a couple" is now
   "Sharing costs" (on purpose). Fixed with tests/ue-e2-words-back.mjs (e2WordsBack, exact title read back), wired into ud-d1
   with a one-line comment; the stored digest is met as it stands (1/1 pass). No digest rewritten, no PRINT=1.
The guide test passed: no ask names a button this run renamed.
npm run -s check: OK. leak-guard --worktree: OK. compute.js in the diff from 6a1ff21: only recurring's billsOf (run 1, a new
export); ue-e2-invariance passes (every compute of the ten pages equal to the base over 37 plans).

## Not done (for the next run)
- 8, second half: Budget's month as chips with a bank file; the reviewer's "Sort them" link on Income statement's pill.
- Before pictures for item 11 are the browser's own pop-up (not capturable by a page screenshot): the base code is the proof.
- Largest-text pictures were read for Budget only (the other four checked by height and no sideways scroll); hidden amounts
  read for Paycheck and Budget (50/30/20), the rest checked by text (no "$" figure leaks).
