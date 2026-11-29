# uc / c3 build log (claude-b): empty and half-empty pages

Worktree: uxb/uc/c3/wt (detached at 0ab3d75). Base copy served on 9729, worktree on 9720. Scripts: c3/shoot.mjs (text + shot).
First-view before: c3/fv-before.txt. Design: c3/design.md. Design-log entries: c3/design-log.md.

## Item 1 p7-empty-prereq-wall + p8-empty-four-chips  (DONE)
- Reproduced: empty annuities / cash-flow / projection (shots/p7-empty-prereq-wall-before-*.png).
- needs.js: needButtons -> one block (heading, one button, .steps checklist); needsFirst(ui, missing, lead, fallback) for pages.
- Pages edited (smallest change, outside my file list but nobody's in this batch): retirement cash-flow, withdrawal-order,
  roth-conversions, withdrawal-strategy, sequence-risk, buckets, rmd, historical, monte-carlo, scenarios/advisor-plan.
  early-access unchanged (it appends needButtons into its hero).
- Tests changed on purpose: withdrawal-order "needs.js turns..." labels + "every empty retirement page" hrefs/classes;
  sweep-x3 "Type what you'll spend" -> "Add what you'll spend"; advisor-plan source pin needButtons -> needsFirst;
  historical/monte-carlo "simple first" words; cash-flow y2 invariance: words compared only for plans that can run
  (a not-ready plan's words are the changed block; figures still compared for all 45+).
- First view (empty plan words): cash-flow 82->46, historical 53->22, monte-carlo 53->22, withdrawal-order 75->39,
  withdrawal-strategy 75->41, roth 74->38, buckets 103->72, annuities 123->102, advisor 138->102, sequence 52->50;
  early-access 49->57 (+8: its three chips, 9 words, became the 17-word block; no known.json entry, within budget).
- Not done: projection (track c1) still draws its own steps + "Expenses ›" chip; healthcare, contributions, claiming,
  medicare do not use needs.js (own words); the frame's extra "Set up my plan ›" row is batch ub's (guide frame).

## Item 2 p6-limits-blank  (DONE)
- Reproduced H.empty and family (shots/p6-limits-blank-before*.png).
- Gate: no adults, or (no pay AND nothing going in) -> question hero + one button; else answer hero. Kept: plan with
  contributions but no pay shows the page (test "review o1 F4" plan; the room is worked from the dollar limits).
- "Other limits" became the vocabulary's "3 more limits" (kind more); Roth rules = "How this is worked out" (kind how).
- Test changed on purpose: limits module S11 parts map now lists roth-how and limits.
- First view: plan 430/32 -> 276/23 words/figures, empty 293/11 -> 29/0.

## Item 3 p9-overdue-on-nothing  (DONE for estimated + withholding)
- Reproduced retiredCouple estimated ("$1,241 behind: pay it now", "only $0 withheld"); withholding showed no "overdue".
- Gate: !rets && !holdBack && !viaPay && hasIncome && needsEstimates && no SE tax && withholdingFrom "none" && !withheldTyped && !paidTyped.
- "No, none" writes the existing fields withheld 0 + withheldTyped true (no new field, no DATA_MODEL change).
- Walk (walk3.mjs, port 9721): No, none -> "$1,241 behind: pay it now ... nothing withheld yet"; reload kept; Yes -> federal?show=withheld
  focus on "Figures the plan cannot see"; Back -> estimated question again.
- Decision: self-employment income alone is not asked (Rae in estimated tests: payments are what is asked).
- Not done: Federal estimate's headline (batch ub holds taxes/federal).

## Item 4 p2-forecast-alarm-on-nothing  (DONE)
- Reproduced freelancer "Short on 11/29/2026" (shots/p2-...-before.png). After: "Not enough to go on yet", two rows, The figures (lazy).
- thin = no positive event in the window OR found+planned+fromDebts < 3. samMidSetup also thin (income, 2 items). family, patLee unchanged.
- Not done: the reviewer's amber hero for a real shortfall and the separate estimated-tax notice ("Already paid? ›"): the
  first is a kit colour (no hero variant exists without base.css), the second outside the item's text.
- The month folds in "What is expected" are still hand-written <details> (pre-existing; untouched).

## Item 5 p1-02  (DONE)
- Reproduced samMidSetup "Needs work: 21 out of 100" (shots/p1-02-before.png).
- compute gains notYet {spending, parts} (scored unchanged); one cause counted once (askedIn, protection-with-retirement), goals left out.
  samMid/patLeeMid/r8 no-spending plans -> No score yet. sam (37), jordan (29), renterDebt (14), family, patLee, retiredCouple keep scores.
- Tests changed on purpose: health-score invariance + tests/one-answer-invariance drop the new notYet field before digesting;
  tests/wording-verify l001: historical now shows the needs block (item 1), its old sentence pin replaced.
- Readers of the score: annual-review (mine, item 6 says "not yet"); NOT DONE: reports/plan-summary view still prints
  "Plan health: N out of 100" and ai/critic sends the number for a notYet plan (not my files): they should read health.notYet.

## Item 6 p12-02  (DONE)
- Reproduced empty: "0 out of 100 (needs work)" under Print. After: gate + "Add what you own ›"; samMid: "health score: not yet".
- Gate: no accounts and no transactions (the review's two sources).

## Item 7 p9-cg-zeros  (DONE)
- Reproduced retiredCouple (four tiles, what-if). After: question + 0% room + form open (shots/p9-cg-zeros-after.png).
- No income + no sale keeps the "Add your income" hero (unchanged).

## Item 8 p6-empty-hops  (DONE for allocation, dividends, tax-lots, holdings)
- Test changed on purpose: dividends module "the page: no holdings" text (per plan button).
- Not done: fees, asset-location, performance, rebalance (not my files) still say "Add holdings"/two buttons; they can
  import firstStep from modules/investments/holdings/first.js.

## Item 9 p8-pension-form-first  (DONE)
- The age default follows the self (or first adult) at first draw; it does not follow a later change of "Whose" (noted).

## Item 10 p7-annuities-form-first  (DONE)
- Walk (walk10.mjs, 9722): patLee typed 200000 / 1100 -> "Quote 1" card with the plan-now/with-it table; reload kept.
- moreOpen false for a new quote (the kit would open the fold because whose-life and age are prefilled).

## Item 11 p10-01  (DONE)
- Walk (walk11.mjs, 9723): samMid typed 250000 only -> "Term life for Sam added."; reload kept it.
- Decision: kind stays a select (10 kinds), not chips. The edit form's Remove placement unchanged (not in the item).

## Item 12 p12-01  (DONE)
- Reproduced with 6x CPU slow-down (gs.mjs): before "Checking your plan against bad years..."; after WAITING line.
- Test changed on purpose: goal-seek module test's headline alternative.
- Not done: projection (track c1) has the same held headline wording on Will the money last?.

## Item 13 p5-empty-confident-answers (goals/house)  (DONE)
- Walk (walk13.mjs, 9725): empty phone typed 410000 in the price box -> "A $410,000 home", $2,550 a month; reload kept.
- Tests changed on purpose: house module "C9 the page" (example line) and "C9 S11" (The figures shut while an example).
- First view: plan 294/22/5 -> 249/20/1 (words/figs/boxes), empty 219/12/5 -> 174/10/1. Filled buttons 1 -> 0 on the
  first view (Work it out is inside the shut part; the price box saves on leaving).
- Not done: goals/vehicle "$0 Saved by then" and goals/charitable "0%" (another builder's pages).

## Whole-track checks (after item 13)
- Required list (first-view 1-6, modules, more, static-host, wording*): first run 432 pass / 3 fail:
  S9 annuities + policies (a form with no required figure saved with a random id either way: now nothing is saved without
  You pay + It pays a month / What it pays on a new policy), S10/S11 forecast (month folds by hand; the page adopted more.js:
  months are part() rows now, and an S11 test added to forecast's module test). Re-run of first-view 1-6 + touched modules:
  282 pass, 0 fail.
- first-view.known.json --write over my pages: every change lowers or drops an entry (diff read).
- Rises outside the counts file (pages with no entry, within budget): allocation/dividends/tax-lots +9 words (the required
  sentence "Start with the account you invest in; then the funds inside it."), early-access empty +8 (needs block),
  limits empty parts 0->1 and filled 0->1 (the "3 more limits" row and the one button the review asked for).
- Invariance: tests/uc-c3-invariance.mjs + .json: health-score and annual-review compute over 36 plans (fixtures,
  archetypes, 4 personas finished and half way, empty) equal 0ab3d75's without the new notYet fields (digests written
  from the base copy; cmp SAME). No other compute.js changed (git diff 0ab3d75 --stat '*compute.js').
- npm run -s check: OK. leak-guard --worktree: OK.
- Look (look.mjs, 9726): 16 pictures at 320/390, dark, Largest, amounts hidden; no page wider than the screen, no errors.
