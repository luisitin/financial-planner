# ud/d3 build log (claude-b)
Worktree: wt (detached from c4e226f). Before pictures: shots/*-before.png (base on 9769). Plan: design.md.
Shooter: tools/shoot.mjs <root> <port> <jobs.json>.

## Reproduced on the old app (2026-11-29)
- p1-09 real (family: hero, Each month's money, 11 steps with reasons). shots/1-p1-09-before.png
- p1-12 real (step 2 sends to Net worth). shots/2-p1-12-before.png
- p1-13 real ("The October 2026 check-" / "in" at 390). shots/3-p1-13-before.png
- p1-14 real (answers above questions, 5 rows). shots/4-p1-14-before.png
- p1-19 real (survey words, source lines on every card). shots/6-p1-19-before.png
- p1-17 real (sources fold, 70 tables). shots/7-p1-17-before.png
- p1-22 real (new phone: 4 to do). shots/8-p1-22-before.png ; p1-25 real (pill on its own line). shots/8-p1-25-before.png
- p1-29 real ("due", "its turn comes on Next best action"). shots/9-p1-29-before.png

## Items
- (1) p1-09 DONE f12b445. NBA renamed "What to do with spare money"; order card done/now/then + "N more steps"; how part. first view 700w/37f -> 108w/10f (known.json lowered). Tests: NBA module.test 741 & z1(d) updated on purpose; S11 + 2 new tests.
- (2) p1-12 DONE 4fada14. saveTotals/totalsBefore/putTotalsBack/totalsNow in monthly-review compute (additive); hero button; walk: save -> green line + Undo; Undo; reload keeps it.
- (3)+(10 check-in part) p1-13/p1-24 DONE 047c006. Titles, (optional), Your October check-in nowrap, Which month chips; Done word.
- (4) p1-14 DONE 52c50da. Question first rows. Kept R19 (rest never hides <3 rows) so 5 answers show, not "2 more answers". quick first view 420w/12f -> 337w/2f.
- (5) p1-15 DONE e630221. lastWords plain answer + good flag; plain notice. Empty-submit words ("2 boxes need a fix") are the form kit's (core/ui/dom.js): NOT DONE, not my file.
- (6) p1-19 DONE 6e81c9a. Title "How am I doing?", one sentence, typical household / years of pay / nothing saved yet, sources part at the foot, "Add your birth date ›". first view 340w/28f -> 247w/23f.
- (1 follow-up) 26d9afb: only "check" steps stay beside the three (Riveras showed 9 rows); how-part status "about $1,960 spare" while guesses carry it.
- (7) p1-17/p1-27/p1-16 DONE 406daa3. Sources part "Where these numbers come from" (title from the vocabulary: "Where our guesses come from" failed S4), one row per publisher (org), single-table publishers in "Others" (S7/R14); open part ~1,070 px (was 16,864). Hero "Looked over on Nov 29. 3 figures are still our guesses."; emptied Better guesses card gone; 1350 -> "That looks too high for an interest rate. Type a rate between 0 and 60, like 6.5." (interest rates >60 refused; other rates >100). Save stays outlined while "Use the new guesses" shows.
- (8) p1-22/p1-25 DONE cf1a7f4. Empty: "Nothing to look at yet" + "Set up my plan ›" (the frame hides its own way-on row: same href). Pill under title, fix red. Hero "1 to fix now, 3 to check, 2 for when you have time".
- (9) p1-29 DONE d51b223. goalLine/dayWords/monthOnly/onceWords in timeline compute; check-in uses them. Family: exactly the two target sentences.
- (10) p1-24 DONE in my views (NBA order rows, check-in steps): green tick + small "Done", normal text colour.
- c94b800 catalog names.

## Checks (2026-11-29)
- module tests: next-best-action 57/57, monthly-review 32/32, quick 32/32, benchmarks 17/17, guesses 104/104 (+10 guesses-related tests/*: 254 pass), alerts + monthly + timeline + critic 112 pass (after timeline words updated), dashboard ok, debt/ratios 12/12.
- tests/ud-d3-overview.test.mjs 6/6; tests/ud-d3-invariance.test.mjs 1/1 (10 computes x every invented household vs ../base: only the named word fields differ).
- first-view*, wording*, more, modules, static-host, guide module: 491 pass; 2 fail -> 503 catalog names (fixed c94b800); 105 retirement/projection S7 "What this answer rests on" for renterDebt: passes alone in wt and base (flaky under concurrency, not my page).
- npm run -s check: OK. leak-guard --worktree: OK.
- invariance set: worked-balance, year-change, chance-draws, crypto: pass except as listed under 'for the lead'.

## For the lead (stored digests that moved only because words changed on purpose; not rewritten, no PRINT=1)
- tests/one-answer-invariance.test.mjs: 21 plans fail. Cells: `timeline` (16 plans: card-gap, family, held, sample, 01..07, 09..13, earlyRetiree, demo: a goal event's `detail` "$X due. ..." -> "$X by <date>. ..." p1-29) and `alerts` (3 plans incl. empty plan: `alerts[no-accounts|no-income].detail` "every projection" -> "every forecast", "The app needs" -> "Your plan needs" p1-22). Test 156 "the search's ceiling ..." fails only as the loop's collection is cut by those asserts. tests/ud-d3-invariance.test.mjs proves no figure moved in those computes.
- modules/transactions/categories/module.test.mjs test "gap next-60 #16 invariance ... every reader": the reader overview/monthly-review moved: step titles ("Bring in the bank files" -> "Add this month's bank file", "File what came in" -> "Sort the new transactions", "Spending against the budget" -> "Compare spending with your budget"), details ("Today's totals: $X. Save them with ..." -> "Today's totals: $X.", "Optional: the app works without transactions; ..." -> "The app works without them; ...", "Comes after the bank files." -> "Comes after the bank file.", "Needs the bank files." -> "Needs a bank file.", "Every transaction in X is filed." -> "... sorted.", goals step's waiting sentence).
- tests/worked-balance-invariance.test.mjs "with none of them, every reader of accounts, the four pages and the writers": the readers whose words moved (overview/monthly-review step titles and details; overview/timeline goal details; overview/alerts two setup details, where they need accounts). tests/ud-d3-invariance.test.mjs shows nothing else in them moved.
- Guide asks: modules/overview/guide/module.test.mjs passes; no ask names a button I renamed (the check-in's "Next: Save the month's net worth ›" became "Save today's totals", not named by journeys.js).
- DESIGN_LOG entries: design-log.md beside this file.

## Not done
- p1-15 empty submit "2 boxes need a fix: ..." -> "Fill in 2 boxes: ...": the form kit's words (core/ui/dom.js), not mine and frozen this batch.
- p1-14 "three rows and '2 more answers'": R19 (rest() never hides fewer than three rows) keeps all five answers, now two lines each; the tool starts on the first screen anyway.
- p1-19 card sentences still say "the median for families whose head is 35 to 44" / "0.0 times a year's pay": benchmarks compute words, pinned by sweep-x3 invariance digests; left for a later words pass.
- p1-29 Plan health score's copy of the old goal sentence ("when its turn comes on Next best action", health-score/compute.js:194): another track's file.
- p1-24 Guide (base.css .steps li.done line-through) and Dashboard checklist: core/ui/base.css and other tracks' files.
- Other pages still name "Next best action" on screen: ai/critic view (button "Open Next best action"), goals/goals view ("after the steps before it on Next best action"), goals/prioritizer view (link "Next best action"), retirement/contributions view ("The question stays on Next best action"). Not my files: they should say "What to do with spare money".
- Hand-written <details> left in guesses view (Skipped for now, Read from your bank files, Matters less / More of our guesses, What the plan assumes) and alerts view (Fine for now, Housekeeping): not part of these items; convert in the opt pass.
- p1-25 the monthly check-in's attention step still says "1 to fix, 3 to check, 2 to do" (compute words) — left as is.
