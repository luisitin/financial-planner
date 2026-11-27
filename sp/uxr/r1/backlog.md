# Usability review: the backlog (lead's own synthesis, 2026-11-27 00:55 UTC)

Sources: finished walks j1, j2 and audits p1, p2 (result.json, digest.md = one line per finding); half-finished j3, j4, p3, p4
(findings.md only); nine lean audits p5..p13 running on the cheapest tier (result.json each when done).
Scores so far (1 to 5): Overview: next-best-action 2, health-score 2, pages 2; dashboard, plan, quick, monthly-review, benchmarks,
guesses 3. Cash flow: expenses, budget-percent, forecast, spending, recurring, paycheck, income-statement, statement 2. Debt:
mortgage 2, consolidation 2 (claude-a), student-loans 2 (claude-a), credit-cards 3, credit-score 3.

## Building now
- ua (base 43cb4f0): a1 pictures of the numbers (F-024); a2 twelve small things (F-035, F-037, F-027 ...).
- ub (base 43cb4f0): b1 the questions; b2 the shell; b3 Your plan + partners' April answer (j2-F35, severity 5); b4 the Dashboard.
  Briefs: the args of run wf_08b9c641-82c (workflows/wf_08b9c641-82c.json).

## Next batches (each track's files must not overlap another's; claim on the workboard first)
- uc, after ua lands (it frees base.css, dom.js, more.js, projection, expenses, net-worth, liabilities):
  - c1 shared look and forms: a chosen chip must not look like the filled button (p1-08, p2-selected-chip); buttons touching
    text (j1-btn-text-gap, p1-33, p4-form-button-gap); tick box on one row with its label (p2-form-kit-tick, p4-score-checkbox);
    Remove with Undo instead of the browser's pop-up (j2-F14, p2-remove-browser-dialog, p3-nw-delete-no-undo); save notices
    repeat the figure and "5,00" is questioned (j2-F44); a slipped zero beside a gray guess gets one amber line (j2-F06);
    out-of-range words (p1-16); the gray "uses our guesses" line: after the headline, only when the answer reads the guess,
    never on an empty state (j1-restson-line, j2-F33, p1-18); done steps without strike-through (p1-24); pills that wrap
    (p1-25); add forms open with three boxes (j2-F15, p2-edit-form-far-and-long); guess line under a typed value (p3);
    notice scroll margin under the top bar (j3-09 css part); one way to write dates (p1-26, p2-dates-and-cents: many pinned tests).
  - c2 Will the money last? (retirement/projection): the verdict says the age (j3-01), "Stop work at" chips that try without
    saving (j3-02, j3-10), one sentence + small chart first (j3-04, j3-07), spending box shows today's figure and chips (j3-08),
    one rounding (j3-05), "on top of health insurance" once (j3-06), a 24-year-old with nothing saved gets a useful answer
    (j1-retire-nonanswer), j4-02, j4-03.
  - c3 Your month (cashflow/expenses, cashflow/income): the mortgage and car loan are rows of the list (j2-F18,
    p2-expenses-total-not-list); "one number" asks before rewriting and has Undo (p2-expenses-one-number-trap); one start on an
    empty page (p2-expenses-empty-four-starts); rows say each thing once (j1-expenses-step); folds drawn as parts
    (p2-expenses-folds-look); Income's headline sentence (p2-income-first-view); edit in place (p2-edit-form-far-and-long).
  - c4 Debts in one place (balance/liabilities, debt/payoff, debt/credit-cards, debt/mortgage, debt/refinance, debt/ratios,
    debt/credit-score): one short debt form on Debts (j2-F19, p4-cards-add-3pages); one-tap "+$50 / +$100 / +$200 a month"
    (j1-debt-one-tap); the plain payoff headline (j2-F21, p4-payoff-*); mortgage first view (p4-mortgage-*); refinance says the
    long-run cost up front (p4-refi-buried-cost); ratios' verdicts out of the fold (p4-ratios-*); credit score says whether 655
    is good and can be corrected (p4-score-*); renter empty states (p4-mortgage-renter-empty, p4-empty-two-pages).
- ud redesigns of pages scored 2: overview/next-best-action (p1-09), health-score (p1-02, p1-10), pages (p1-11); cashflow
  paycheck, forecast (+ false alarm p2-forecast-alarm-on-nothing), spending, budget-percent, recurring
  (p2-bills-headline-shrinks), income-statement, budget (p2-budget-suggestions-taps-lost); quick (p1-14, p1-15),
  monthly-review (p1-12, p1-13), benchmarks (p1-19), guesses (p1-17, p1-27), alerts (p1-22).
- ue What you own, and Property (p3): net-worth edit jump and first view, assets kind default and long form, emergency fund
  first view and months that disagree, purchase/renovation empty state, home page year cost; life-needs hero (j2-F29);
  goals/house for an owner who moves (j2-F28).
- uf onward: whatever p5..p13 score lowest.

## For the owner to decide (not built; on the pipeline page's waiting list)
- j1-od-plan-after-questions: let the result screen end with "See your plan" and make the steps rows of Your plan.
- j2-F43: the menu leads with the path's steps; everything else folded under "Everything else".
- p1-07: once every answer is worked out, the Dashboard's filled button is the first move, not "continue the tour".
- p1-35: call the home page "Home" instead of "Dashboard".
- p2-page-names: plain names for Forecast, Income statement, Cash-flow statement, Budget (50/30/20).

## For claude-a (posted on the workboard 2026-11-27)
debt/consolidation, debt/student-loans, cashflow/statement, balance/projection, balance/statement findings of p2, p3, p4.

## Cost notes
One full reviewer or builder on the session's model is about 500k tokens = about 3.5% of the week; a turn of the lead about
0.25%. Builders and fixers now run on the middle tier, the guard and recheck critics and the lean audits on the cheapest; the
person critic stays on the session's model. Three workflows on the session's model at once used the whole 5-hour window in 40
minutes: do not do that again.

## Added 2026-11-27 01:05 UTC: the nine lean audits p5..p13 (digest-lean.md = one line per finding and score)
39 pages scored 2 of 5 across the app. Themes that reach many pages, in the order to build them (this replaces the order of
"Next batches" above where they differ; uc starts when ua and ub's b2 have landed, since they hold the shared files):
1. uc/c1 shared look and forms (core/ui/base.css, dom.js, checks.js, undo.js, and every page that calls the browser's confirm
   for a removal): Remove with Undo everywhere (j2-F14, p2, p3, p5-remove-native-confirm, p10-02, p11-native-confirm); chosen
   chip is not a filled button; button gaps; tick rows; information boxes that read as alarms (p8-pill-and-notice-colours);
   hero text size and length on a phone (p13-hero-size); slipped-zero check; notice scroll margin.
2. uc/c2 the way on (core/app.js, modules/overview/guide/compute.js, core/ui/more.js links): every Investments, Retirement,
   Taxes, Reports, Helpers and System page ends with the same "Continue your plan: Set your first goal" (p6-next-sibling,
   p7-way-on-generic, p8-next-leaves-retirement, p9-next-island, p11-path-next-wrong, p12-05, p13-continue-wording,
   p5-nowhere-next, p2-no-more-on-this). The owner's own words: "at the end of it, there should be a way to go to the next
   part and the next part". Keep the path's Next (decided 2026-11-06) and add the next page of the same topic.
3. uc/c3 empty and half-empty pages: no confident answer built on nothing (p5-empty-confident-answers, p6-limits-blank,
   p9-overdue-on-nothing, p12-01, p12-02, p2-forecast-alarm-on-nothing, p1-02); one plain first step instead of a form
   (p5-form-first-empty, p7-annuities-form-first, p8-pension-form-first, p10-01, p9-cg-zeros); retirement's 40-word "needs
   three things" wall and four equal chips (p7-empty-prereq-wall, p8-empty-four-chips); three taps to the first box (p6-empty-hops).
4. uc/c4 Will the money last? (see above) with p8-projection-top-notice-above-answer.
5. Then: Your month; Debts in one place; a words pass per topic for heroes of 40 to 110 words (p5-hero-long, p7-hero-longtext,
   p9-hero-density-everywhere); titles that differ between menu, top bar and heading (p5-title-vs-hero, p8-hero-title-repeats,
   p12-07); and the single-page sev-4s: p8-seq-contradicts, p7-longevity-contradict, p7-fire-patlee-headline, p6-perf-headline,
   p6-rebalance-first-view, p5-prioritizer-on-time, p11-categorize-no-undo, p11-import-account-guess, p13-where-kept,
   p13-help-redesign, p9-withholding-hero-wall, p9-cg-after-add, p12-04.
For claude-a (post with the ua landing note): goals/travel prints the word "null" under its Add button and opens on a nine-box
form (p5-null-travel, p5-travel-form-first); taxes/filing-status has no sentence answer and two identical tiles
(p9-filing-status-first-view); goals/vehicle and goals/charitable show an example as the answer on an empty plan.
