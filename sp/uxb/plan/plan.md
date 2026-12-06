# Usability campaign: the rest of the plan

Worktree read: $SP/uxb/plan/wt (commit 807bfb9). Review: $SP/uxr/r1/digest-lean.md (184 findings; 120 of severity 3 or 4, each with a status below).

## Jobs, in order

### j01  Federal estimate: ask before saying overdue

Pages: taxes/federal. Findings: p9-overdue-on-nothing, p9-hero-density-everywhere, p9-federal-empty-folds. Severity 4. Files: modules/taxes/federal/** plus new tests.

FINDING p9-overdue-on-nothing, p9-hero-density-everywhere, p9-federal-empty-folds (severity 4; read each in full in $SP/uxr/r1/p9/findings.md and result.json by its id, pictures in $SP/uxr/r1/p9/shots/).  
TODAY: A retired couple who typed no tax withheld and no payments reads the headline '$1,241 of tax is overdue now' over 'You have not entered any tax withheld or any estimated payments yet, so you still owe about $1,839: ...'. For the same plan Estimated payments asks first ('Has any tax been taken out of your income this year?', 'Yes, I'll type it', 'No, none'): the two pages contradict each other (design log 'Ask before saying behind', 2026-11-26, left this headline for later).  
WHAT TO BUILD  
1. While nothing about tax withheld or paid is typed and the plan can see none (the condition Estimated payments asks on: read it, and import its question ASK from modules/taxes/estimated/view.js; retype neither), the headline is that question with its two answers; the words overdue, behind and late appear nowhere.  
2. 'No, none' saves what the sister page saves, with a green line that names the new answer and Undo; only then may the page say overdue. 'Yes, I'll type it' opens the part with 'Federal tax withheld so far', box ready, writing nothing.  
3. Every other state keeps one true written sentence: a refund, money owed after tax was typed, withholding the plan can see, self-employed, a couple, no income yet (one filled 'Show my tax', the Income page as a quiet link, no rows that hold nothing).  
4. Under any headline one idea of about 25 words; the rest in a shut part of core/ui/more.js, with a title and a status the first-view check allows. A test draws both pages for the retired couple and the freelancer of qa/: never one asking while the other accuses.  
REVIEWER'S FIX: an example; a rule in more.js that hides empty parts is core/, not yours: leave the empty rows out in this view.  
MUST STAND: the guide's steps name the answer at the top, the part 'Figures the plan cannot see', the box 'Federal tax withheld so far' and the button 'Save figures': all keep their names, as does 'Show my tax'; saves keep their green line. The test in this module that pins the overdue sentence is yours to rewrite.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Ask before saying behind (Estimated payments)' 2026-11-26; '2026-11-12 Simple first' (Owner chose: simple by default, with the detail one quiet tap away.)

Risk: Reads ASK and the asking condition from taxes/estimated, which job j14 edits and must keep. A stored digest of this page's words is met with a words-back helper.

### j02  Plan summary, Retirement report, Tax report: answer first

Pages: reports/plan-summary, reports/retirement, reports/tax. Findings: p12-04, p12-10, p12-08, p12-17. Severity 4. Files: modules/reports/plan-summary/**, modules/reports/retirement/**, modules/reports/tax/** plus new tests.

FINDING p12-04, p12-10, p12-08, p12-17 (severity 4; read each in full in $SP/uxr/r1/p12/findings.md and result.json by its id, pictures in $SP/uxr/r1/p12/shots/).  
TODAY: Plan summary and Retirement report open with a filled 'Print or save as PDF' and one paragraph of about 70 words ('This plan is for Pat (61) and Lee (59). ... Plan health: 92 out of 100 (strong).'). Tax report tells a retired couple 'Your next dollar of regular income is taxed at 19%; $6,410 more taxable income fits in the 10% bracket before 12% starts.', which reads as a contradiction. A plan with too little offers a button named only 'People'.  
WHAT TO BUILD  
1. Each opens with a one-line headline that is the answer (whether the money lasts and to when; for Tax report the year's tax and what comes back or is owed), true when it lasts, runs out, for one person, a couple, a plan resting on guesses.  
2. Then a short version of three or four lines under 20 words each, from the figures the paragraph holds today; none dropped, the rest reads on in the sheet. Printing stays on the page, working as today, after the answer; one filled button on the first view.  
3. Tax report says why the next dollar costs more than its bracket whenever it does, in the words Bracket explorer uses ('more than the bracket: benefits or gains get pulled along'), and nothing extra when it does not; amounts owed read '-$120,000' or 'owed $120,000', never in brackets; 'Adjusted gross income' in plain words once.  
4. A plan that cannot fill the report says what is missing as a checklist with one verb button ('Add your birth date'), using modules/retirement/needs.js (import, do not edit).  
REVIEWER'S FIX: wrong on Tax report: 'After $6,410 more it settles at 12%' is untrue while more Social Security is still being pulled into tax; give the reason, promise no rate. Its fix through modules/reports/report-kit.js is not yours (fourteen pages read it): move the print row inside your own view, as reports/if-something-happens/view.js does.  
MUST STAND: the guide's rows 'A summary to print' and 'A tax summary to print': printing works from each page and the sheet keeps every section; 'our guess' marks and the foot line stay.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Printing a page (F-035)' 2026-11-26; 'Retirement pages that cannot answer yet: one block, one button, a checklist' 2026-11-26.

Risk: report-kit.js must not change. The headline must come from the compute the sheet uses, or screen and paper disagree. Quotes Bracket explorer's words, which job j21 keeps.

### j03  Pensions: say whether a pension is counted once

Pages: retirement/pensions. Findings: p8-pension-double-count, p8-add-feedback-position. Severity 3. Files: modules/retirement/pensions/** plus new tests.

FINDING p8-pension-double-count, p8-add-feedback-position (severity 3; read each in full in $SP/uxr/r1/p8/findings.md and result.json by its id, pictures in $SP/uxr/r1/p8/shots/).  
TODAY: A couple whose Income page holds a pension reads 'Already counted from the Income page: Sam's pension ($1,500 a month). Add it here too to see the choices.' After adding one the green line is only 'County plan added.' The code counts both unless the new pension has the same person and the same name or a yearly amount within $12 (incomePensions, modules/retirement/projection/compute.js).  
WHAT TO BUILD  
1. The notice offers one tap that fills the form with the Income page pension's person, name and amount, so the one added here is the same pension, counted once; nothing is written until 'Add pension'.  
2. The green line says the truth for this save: counted once (it stands in for the Income page's), or that the plan now counts two pensions, with the yearly sum and what to do; it sits with the new record, title on screen, with Undo.  
3. While an Income-page pension and one typed here for the same person are both counted, an amber line near the answer says so; with none on the Income page, or truly different pensions, nothing extra.  
4. Tests: none on Income, a match by name, by amount, by neither, two people with one each.  
REVIEWER'S FIX: wrong as written: 'The plan still counts this pension once' holds only in the matching case. Changing what the projection counts is not this job; if the rule is not exported, repeat it in this compute.js with a test against incomePensions.  
MUST STAND: design log 'Pensions: people first, four boxes' (2026-11-26); the guide's 'tap Add pension' (name stays); 'Fill this in first.' / 'Type an amount first.'; remove with Undo.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Pensions: people first, four boxes' 2026-11-26; 'A save says the figure back (j2-F44)' 2026-11-26.

Risk: A wrong sentence here is wrong money (a pension counted twice): test the match rule against retirement/projection's own function, read but not edited.

### j04  Assumptions: what the plan assumes, in one sentence

Pages: system/assumptions. Findings: p13-assump-banner, p13-assump-answer, p13-assump-fold-label, p13-assump-pct-hint, p13-assump-help-links. Severity 4. Files: modules/system/assumptions/** plus new tests.

FINDING p13-assump-banner, p13-assump-answer, p13-assump-fold-label, p13-assump-pct-hint, p13-assump-help-links (severity 4; read each in full in $SP/uxr/r1/p13/findings.md and result.json by its id, pictures in $SP/uxr/r1/p13/shots/).  
TODAY: Assumptions opens with an amber 'You have not looked the other numbers over yet. They are under All the numbers; saving with that open marks them as reviewed.', tiles 'Changed from defaults 0 / all defaults' and 'Stocks after inflation 3.9% / bonds 1.0%, cash -1.0%', small print 'Percentages are typed as plain numbers: 7 means 7% a year.' and, under the part, 'Save keeps these two numbers. To look the rest over ... open All the numbers first.'  
WHAT TO BUILD  
1. First, one sentence a person can repeat, from the plan's numbers: what prices and stocks are taken to do each year, and what is left after inflation in words ('cash loses about 1% a year', never '-1.0%'). No tile that is a zero.  
2. The review notice stays in sight (the owner's) as one plain sentence: the other numbers are not looked over yet, with the tap that opens them, or looked over on a date. It no longer explains how saving works.  
3. The button says what it will do, as today ('Save' with the part shut keeps the two numbers and leaves the review date; 'Save and mark as reviewed' with the numbers in view); the green line says which happened. The note under the part and the percent hint go. Opening a part writes nothing.  
4. Inside the part each box has room under its help line; a default reads as the box does ('Default: 3%'); the shut row keeps its count of changed numbers.  
REVIEWER'S FIX: wrong twice: removing the notice is the owner's; 'mark reviewed on opening the fold' breaks 'opening never changes the plan'. 'All the numbers', 'Health costs rise' and 'Where these numbers come from' are pinned by the first-view check: keep all three, do not rename or merge.  
MUST STAND: Owner chose A, '2026-09-15 Assumptions, round 17': F1 one plain line and 'Default: 3%' per field, sources in one fold at the end; F2 review status as a notice, one filled 'Save and mark as reviewed' (saving is reviewing), Reset outlined with Undo, green confirmation. docs/OPTIONAL.md R9 row 10. Links with ?show=<field> still open the box. Counts (240 words, 26 figures) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Assumptions, round 17 (phone)', F1 and F2 (review status as a notice; saving is reviewing). docs/OPTIONAL.md R9 row 10.

Risk: Every retirement answer reads these numbers: words and layout only, no default and no save changes.

### j05  Help, Settings: questions first, no tick for nothing

Pages: system/help, system/settings. Findings: p13-help-redesign, p13-help-done-false, p13-settings-pages-list. Severity 4. Files: modules/system/help/**, modules/system/settings/** plus new tests.

FINDING p13-help-redesign, p13-help-done-false, p13-settings-pages-list (severity 4; read each in full in $SP/uxr/r1/p13/findings.md and result.json by its id, pictures in $SP/uxr/r1/p13/shots/).  
TODAY: Help opens with 'How this app works', a checklist ('Start here: 1 of 7 done' / 'Your plan has the basics'), 'Every page' with a search box and a column of topic cards; 'Questions people ask' is last, about 2,600 px down. On an empty plan 'Each debt's rate and payment' is ticked 'Done.' though no debt exists. Settings says 'System 6 of 6 on' where Help says 'System 4 pages'.  
WHAT TO BUILD  
1. Help's first view: one short sentence, the search box and 'Questions people ask'; one tap opens an answer in place.  
2. The topics and their pages stay one quiet tap away in a shut part of core/ui/more.js, with a title and a status the first-view check allows; search still finds every page.  
3. The first steps come after the questions and count truthfully: a step with nothing to do (no debts) is neither ticked nor counted and says so ('No debts to fill in'); all done takes one line.  
4. Settings counts and lists per topic the pages this phone can show plus any the person switched off (so one can be switched back on): Help's number. No PC or helper wording is added.  
REVIEWER'S FIX: an example; its fold titles and statuses are not yours to choose; greying pages with 'needs the PC' goes against the owner's line; icons for Backups and Change log are those pages' module.js.  
MUST STAND: 'Do not undo: the household's view never shows build progress, soon pages, or PC / AI helper / sync wording' (2026-11-06). Owner chose A, '2026-09-15 Settings, round 6': one fold per topic ('8 of 8 on'), pills only when a page was switched, the order Plan basics, Pages, Your data, then the folded connection parts; green 'Saved.'. The words about where the plan is kept belong to a landing batch (not in 807bfb9): build on a commit that has them, reword nothing. Help's 310 words in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Settings, round 6 (phone)', F1, F2, F4. '2026-11-06 The household's view (user view) is the default' (Do not undo line).

Risk: Both pages are also edited by the landing batch (where the plan is kept): start after it lands. Check who else imports the step list in help/compute.js before changing what done means.

### j06  Long-term care, Disability, Estate tax: the answer first

Pages: insurance/ltc, insurance/disability, estate/estate-tax. Findings: p10-04, p10-15, p10-14, p10-16. Severity 4. Files: modules/insurance/ltc/**, modules/insurance/disability/**, modules/estate/estate-tax/** plus new tests.

FINDING p10-04, p10-15, p10-14, p10-16 (severity 4; read each in full in $SP/uxr/r1/p10/findings.md and result.json by its id, pictures in $SP/uxr/r1/p10/shots/).  
TODAY: Long-term care opens with 'Care in later life', statistics ('7 in 10 ...') and the table 'What care costs'; 'Your plan can pay for it and still last.' comes about 1,700 px down. Disability starts with loose grey text and a card per earner. Estate tax starts with a legal paragraph, tiles 'Your estate today' and 'Room under the exemption $29,712,900', its answer 'Federal estate tax is very unlikely to touch this estate.' in small grey text. No filled button on any first screen.  
WHAT TO BUILD  
1. Each opens as Life insurance needs does (modules/insurance/life-needs/view.js is the model): a headline that is the household's verdict, one sentence with the two figures behind it, one filled button for the next useful step.  
2. True in every state the code reaches: one adult, a couple (a line each), can pay and cannot, a policy on file and none, too little in the plan (what to add first; no verdict, no zeros), and for Long-term care while the answer is still being worked out.  
3. Statistics, cost tables, the law and the working go below the answer in shut parts of core/ui/more.js, with titles and statuses the first-view check allows; no fold written by hand remains (Estate tax's 'How the tax is worked out').  
4. Estate tax's tiles say what a person can use ('Tax starts at $30,000,000', what would be owed today).  
REVIEWER'S FIX: an example; every proposed headline must be what compute.js works out ('could pay for 3 years of care' included). A hero helper, ui.stat's label height and a qa check are core/ and qa/: not yours.  
MUST STAND: saves with their green line, removes with Undo, the 'More on this' rows; design log 'Folds written by hand, drawn by the helper' (2026-11-26). Counts (310, 420 and 210 words) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Folds written by hand, drawn by the helper' 2026-11-26; 'Life insurance: two people short answer in two lines (j2-F29)' 2026-11-26.

Risk: Long-term care works its answer out remotely: the headline needs a waiting and a failed state. A verdict moved up is read as advice: it must be the code's own.

### j07  Tax lots and harvesting: one list, a shorter page

Pages: investments/tax-lots. Findings: p6-tax-lots-redesign, p6-hero-walls, p6-jargon. Severity 4. Files: modules/investments/tax-lots/** plus new tests.

FINDING p6-tax-lots-redesign, p6-hero-walls, p6-jargon (severity 4; read each in full in $SP/uxr/r1/p6/findings.md and result.json by its id, pictures in $SP/uxr/r1/p6/shots/).  
TODAY: About 4,000 px and 666 words for a full plan: a long paragraph with '(this is called tax-loss harvesting)', a notice on funds 'not split into lots' with a filled 'Add the lots for BND', six lines on the wash-sale rule, two lists showing the same funds ('Worth selling at a loss', 'If you need cash, sell these first') with pills 'long' / 'short', then a card for every holding, retirement accounts included, each with '+ Add a lot'.  
WHAT TO BUILD  
1. First view: the headline the page already works out, one sentence of about 25 words, one filled button; true for losses to use, none, only gains, no lots typed, no taxable account, nothing invested.  
2. One list first, the purchases worth selling at a loss, saying how long each was held in words ('held over a year'); the order to sell in for cash is one tap away and repeats no rows.  
3. The 30-day rule: one line where a sale is suggested, in full one tap away, amber only when a purchase in the plan would trip it.  
4. Lots are typed only where they matter for tax: taxable holdings keep their cards and '+ Add a lot'; retirement holdings are one quiet group that says why they need none. Plain words at first use (a lot; cost basis as 'what you paid'); a tie and a single lot read right.  
REVIEWER'S FIX: partly out of date: the headline 'Selling at a loss could cut your tax by about $X' and Undo on 'Remove this lot' exist already. Its fold names are not yours: each is a shut part of core/ui/more.js, with a title and a status the first-view check allows, five parts at most with today's three.  
MUST STAND: saves with green lines, 'Remove this lot' with Undo; what the page prints still prints (modules/reports/report-kit.js is not edited); modules/investments/holdings/first.js read only.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Investment pages: the first step by what is missing' 2026-11-26; 'Information is quiet' 2026-11-26.

Risk: Both lists come from one compute: dropping the repeat must not drop a row that is only in the second. The wash-sale condition stays the code's.

### j08  Capital gains: a save says the new answer

Pages: taxes/capital-gains. Findings: p9-cg-after-add, p9-hero-density-everywhere, p9-notice-wording-help. Severity 4. Files: modules/taxes/capital-gains/** plus new tests.

FINDING p9-cg-after-add, p9-hero-density-everywhere, p9-notice-wording-help (severity 4; read each in full in $SP/uxr/r1/p9/findings.md and result.json by its id, pictures in $SP/uxr/r1/p9/shots/).  
TODAY: After 'Add sale' the green line says only 'Sale added.' (or 'Sale saved.'), the screen rests near the form and 'How the rates work', and the changed headline 'Your sales add about $1,560 of tax in 2026' is out of sight above. The first card runs to 45 words plus 40 in grey; hints say 'Schedule D' and '3.8% surtax'.  
WHAT TO BUILD  
1. A save names the new answer in its green line (docs/OPTIONAL.md R7): the sale and what the year's sales now add in tax, or that they add none, with Undo; for a gain, a loss, a loss carried over, several sales, the first added and the last removed.  
2. After the save the new row and its line are in sight and the answer within reach: the shell brings a changed row under the top bar (design log 'After Add or Remove, the changed row, never a blank screen', 2026-11-26); give it the row, do not edit core/.  
3. The first card is the headline and one idea of about 25 words; how the rates work waits in a shut part of core/ui/more.js, with a title and a status the first-view check allows.  
4. Plain words at first use: 'Schedule D, the form that lists sales'; 'an extra 3.8% tax on investment income'.  
REVIEWER'S FIX: its scroll fix is core/place.js: not yours. HSA and FSA is another job; Withholding check is done.  
MUST STAND: design log 'Capital gains before any sale' (2026-11-26): the page with no sale and its part 'Try a sale first' stay; button names; remove with Undo. The line's tax is worked from the plan as saved. Counts (300 words, 19 figures, 4 boxes; 260 empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Capital gains before any sale' 2026-11-26; 'A save says the figure back (j2-F44)' 2026-11-26; 'A save's line is said once' 2026-11-26.

Risk: The tax in the green line must equal the headline after the redraw. Stored digests are met with a words-back helper.

### j09  Chance the money lasts and two more: answer before the note

Pages: retirement/monte-carlo, retirement/historical, retirement/withdrawal-strategy. Findings: p8-projection-top-notice-above-answer, p7-historical-notice-above-title, p8-monte-carlo-bare, p8-strategy-big-number-trap, p8-roth-use-this-one-labels, p8-strategy-rows-crowd-320. Severity 3. Files: modules/retirement/monte-carlo/**, modules/retirement/historical/**, modules/retirement/withdrawal-strategy/**, modules/retirement/ss-notice.js (additions only) plus new tests.

FINDING p8-projection-top-notice-above-answer, p7-historical-notice-above-title, p8-monte-carlo-bare, p8-strategy-big-number-trap, p8-roth-use-this-one-labels, p8-strategy-rows-crowd-320 (severity 3; read each in full in $SP/uxr/r1/p7/findings.md and $SP/uxr/r1/p8/findings.md, and the result.json beside each, by its id, pictures in $SP/uxr/r1/p7/shots/ and $SP/uxr/r1/p8/shots/).  
TODAY: With one Social Security figure missing, the three pages open with a card above the title: 'Sam's Social Security is not counted yet, so this page looks worse than it is. ...' with a filled 'Add Social Security' and 'Sam won't get Social Security', while the answer below reads '70 of 70' or '100 of 100 ... Strong'. How much to take out says 'You could spend up to about $6,500 a month' and rows of '$7,410 a month' to a couple that plans $2,780.  
WHAT TO BUILD  
1. On all three the title and answer come first; the missing figure is one row under the answer, as Will the money last? draws it (ssRow in modules/retirement/projection/view.js is the model: '... is not counted yet.', 'Add it', a quiet 'Sam won't get it', saved with Undo). One filled button in every state.  
2. The row is amber and says 'looks worse' only when the answer could get better; when it is already the best it can be, a calm line. One missing, both, a single person: names read right.  
3. Chance the money lasts: under '100 of 100' a sentence that it is a good sign, not a promise; statuses on its shut parts plain to a layperson within what the first-view check allows (today '9 in 10', 'with a spreadsheet').  
4. How much to take out: the plan's own monthly figure first; a larger 'could spend' figure says in the same breath that it is the most the money could bear, not a target. At 320 px a row reads name, amount, words; 'yours' stays on the name's line.  
REVIEWER'S FIX: its part titles are not allowed: 'How the pretend futures end', 'How this is done' and 'Never run the savings down' are pinned and stay. It saw no green line after 'Use this one': check; it must confirm and offer the way back.  
MUST STAND: Owner chose A, '2026-09-16 Pass 4 round 1 (retirement pages)': F1 the chart stays on If history repeated's first view; F3 'Use this one' on its own line, 'lasts to the end (95)'. The guide's first line 'This year, take about $X from savings.' stays first of the answer. modules/retirement/ss-notice.js: add, change nothing (retirement/projection's test reads 'so this page looks worse than it is' from ssNotice). retirement/projection and roth-conversions are not edited. Counts (How much to take out 310 words, 13 figures) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-16 Pass 4 round 1 (retirement pages)', F1 (phone-size chart on the first view) and F3 (How much to take out: 'lasts to the end (95)', buttons on their own line).

Risk: ss-notice.js is read by four pages and pinned by retirement/projection's test: additions only. Two pages work slowly: the row must not jump when the answer arrives.

### j10  What matters most: say what the big figure is

Pages: scenarios/sensitivity. Findings: p12-09, p12-08, p12-16. Severity 3. Files: modules/scenarios/sensitivity/** plus new tests.

FINDING p12-09, p12-08, p12-16 (severity 3; read each in full in $SP/uxr/r1/p12/findings.md and result.json by its id, pictures in $SP/uxr/r1/p12/shots/).  
TODAY: Under 'When Social Security starts moves your plan the most' the page says 'As it stands the plan can pay for about $6,220 a month of spending, after inflation, against the $2,550 it plans.', read as leave to spend more than twice as much. Bars are amber on one side and green on the other though the colours only mean lower and higher. With too little in the plan: its own list and a button named 'Will the money last?'.  
WHAT TO BUILD  
1. The big figure says what it is wherever it appears: the most the plan could spend a month and still last, the planned figure beside it as the person's own, and that the most is not a target; true when it is above the plan, equal, or below (then a warning, said as one).  
2. The headline still names what moves the answer most; true on a tie (name both) and when nothing moves it.  
3. Bars carry no good-or-bad colour: a neutral shade and the accent, with 'less' and 'more' and the figures at the ends ('at 62: $5,210', 'at 70: $6,530'); a one-sided bar still reads.  
4. A plan that cannot answer shows a checklist and one verb button, using modules/retirement/needs.js (import, do not edit).  
REVIEWER'S FIX: an example; Goal seek, named in p12-09, is not this job.  
MUST STAND: the ways on 'How far each change could go ›' / 'What it would take ›' and 'Check the figures we use ›'; the page saves nothing. Name the figure as Will the money last? names it. Counts (180 words, 19 figures) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Retirement pages that cannot answer yet: one block, one button, a checklist' 2026-11-26; 'A quick answer says yes or no, and green only for good news (p1-15)' 2026-11-26.

Risk: The same figure has a name on Will the money last?: two pages must not name one figure two ways.

### j11  If something happens to us, Export: nothing dead offered

Pages: reports/if-something-happens, reports/export. Findings: p12-12, p12-03. Severity 3. Files: modules/reports/if-something-happens/**, modules/reports/export/** plus new tests.

FINDING p12-12, p12-03 (severity 3; read each in full in $SP/uxr/r1/p12/findings.md and result.json by its id, pictures in $SP/uxr/r1/p12/shots/).  
TODAY: If something happens to us says 'Ready to print: 1 of 5 parts filled in' over a filled 'Print the packet' while rows read 'no one listed yet', '0 of 14 found', 'none yet'. Export on an empty plan says 'There is nothing to export yet ...' and then lists every table, each 'empty ... 6 columns Download CSV' with a dead button: 2,394 px.  
WHAT TO BUILD  
1. The packet's headline counts what is filled in and never says 'Ready to print' while parts are empty; the filled button is the next part to fill in (as the empty plan's 'Start with who to call ›') until the packet is worth printing; printing what is there stays, outlined. All parts filled: 'Print the packet' is the filled one.  
2. The same with nothing filled, one part, all but one, all five; one adult and a couple.  
3. Export with nothing to export: the sentence and one filled button to where a person starts; no dead rows; what could be exported later one quiet tap away.  
4. Export with some lists filled: those first, with their download; empty lists gathered in a shut part of core/ui/more.js, with a title and a status the first-view check allows; 'N columns' off the first view.  
REVIEWER'S FIX: an example; 'until 2 parts are filled' is its guess: choose the rule from what makes the packet useful and write it in the README.  
MUST STAND: the five parts' rows and saves with green lines; the printed packet holds every part; every download that works today still works; report-kit.js is not edited. Export's 330 empty-plan words in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Printing a page (F-035)' 2026-11-26.

Risk: Never hide the print of a partly filled packet, only stop calling it ready. No table may disappear from Export for a plan that has rows in it.

### j12  Fees, Risk: the avoidable cost first, a short first card

Pages: investments/fees, investments/risk. Findings: p6-fees-headline, p6-hero-walls, p6-jargon. Severity 3. Files: modules/investments/fees/**, modules/investments/risk/** plus new tests.

FINDING p6-fees-headline, p6-hero-walls, p6-jargon (severity 3; read each in full in $SP/uxr/r1/p6/findings.md and result.json by its id, pictures in $SP/uxr/r1/p6/shots/).  
TODAY: Fees leads with 'Fees cost you about $205,346 over the plan' and six lines ('$11,168,265 instead of $11,373,611', 'In broad index funds at 0.05% it would end at ...: $13,571 more'); what a person could act on is the $13,571. Risk leads with 'A bad year could take about $158,684' and eight lines that repeat the four tiles under them.  
WHAT TO BUILD  
1. Fees: the first sentence is what a person can act on, what the plan would keep at the low-cost fee; the whole cost second. Fees already low: the headline says so ('Your investments cost almost nothing to hold' stays). True with funds only, an advisor's fee typed, unknown fees, nothing invested.  
2. Name the saving for what the code compares: cheapFee in fees/compute.js has no advisory fee, so with an advisor's fee typed the saving includes dropping the advisor. Say that, or show the two amounts apart.  
3. Each first card: the headline and one idea of about 25 words; the eleven-million figures and the history in a shut part of core/ui/more.js, with a title and a status the first-view check allows; one fee rate on the first view.  
4. Risk: the paragraph that repeats the tiles goes; one sentence on how often such a year has come and the worst on record; one large figure first. Plain words at first use ('expense ratio' as the yearly fee a fund takes).  
REVIEWER'S FIX: wrong where it writes 'Cheaper funds could keep you about $13,571' for every plan (see 2).  
MUST STAND: stored digests are met with a words-back helper, never rewritten; figures stay the code's; holdings/first.js read only. Risk's counts (200 words, 15 figures; empty 170, 11, 4 tiles) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Investment pages: the first step by what is missing' 2026-11-26; 'A tile that says its answer twice' 2026-11-26.

Risk: A headline about money a person could keep is read as advice: it must be the code's comparison and say what it assumes. The headline is built in compute.js: its tests move with it.

### j13  Withdrawal order: the givens in one quiet part

Pages: retirement/withdrawal-order. Findings: p8-withdrawal-order-three-notices. Severity 3. Files: modules/retirement/withdrawal-order/** plus new tests.

FINDING p8-withdrawal-order-three-notices (severity 3; read each in full in $SP/uxr/r1/p8/findings.md and result.json by its id, pictures in $SP/uxr/r1/p8/shots/).  
TODAY: 'Your order is the best one at the real tax rates' is followed by three boxes before the list: 'Your plan works out tax at one flat rate, so the order changes nothing yet.' with 'Work out tax at the real rates', 'The plan assumes you will spend ...', 'Social Security already paid ...'. Headline and first box pull against each other; the highlighted row's text touches its tinted edge and the pill 'your plan, the best' wraps.  
WHAT TO BUILD  
1. Headline and first sentence never disagree: on one flat rate the headline says the order changes nothing yet and the one action is 'Work out tax at the real rates'; with real rates on, whether the person's order is best, which is, or that the money runs out under every order; orders within a hair: the order hardly matters.  
2. The facts the answer rests on are a shut part of core/ui/more.js, with a title and a status the first-view check allows, which says how many it holds; nothing a person must act on is folded.  
3. The chosen row has room inside its tint, its pill on the title's line or under the words at 320 and 390 px; a tie reads as a tie.  
4. One filled button in every state; choosing an order keeps its green line with 'Put it back'.  
REVIEWER'S FIX: 'The order you draw from barely matters for you' fits a small gap at real rates only, not the flat-rate case; this page's button already names the order.  
MUST STAND: 'Work out tax at the real rates' keeps its name and save (job j21 points to it); 'Try Roth conversions too' is pinned; 'Use this mix' keeps its green line and Undo; design log 'Information is quiet' (2026-11-26). Each headline case has a tested sentence; counts (180 words, 10 figures) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Information is quiet (p8-pill-and-notice-colours)' 2026-11-26: three facts in a row go in one fold.

Risk: The headline cases are tested sentences: a new case needs its own test; a stored digest is met with a words-back helper.

### j14  Estimated payments: the payment first

Pages: taxes/estimated. Findings: p9-estimated-hero, p9-hero-density-everywhere, p9-record-shape. Severity 3. Files: modules/taxes/estimated/** plus new tests.

FINDING p9-estimated-hero, p9-hero-density-everywhere, p9-record-shape (severity 3; read each in full in $SP/uxr/r1/p9/findings.md and result.json by its id, pictures in $SP/uxr/r1/p9/shots/).  
TODAY: For a family on a paycheck the page is headed 'Raise your withholding: about $3,781 more this year' over 75 words ('The IRS treats tax taken from pay as paid evenly through the year ...') and a filled 'Work out the W-4 change' that leaves the page; two notices repeat it and the four payments come last. A freelancer who typed $4,000 reads '$1,333 paid' under three quarters.  
WHAT TO BUILD  
1. The first card says in a headline and about 25 words what to do and by when, in this page's terms: the next payment and date, the total to cover and, where the code recommends it, that more taken from pay does the same job. Both ways offered; the filled button is the one the code recommends.  
2. Every state keeps its true written sentence (docs/OPTIONAL.md R5): the question, none needed, tax held back from an IRA withdrawal, more withholding, behind now, due by a date, all four in, retired couple, not yet split, no income.  
3. The why (the 90% rule, pay counted as paid evenly) once, in a shut part of core/ui/more.js, with a title and a status the first-view check allows; the repeating notices go.  
4. Payments typed as one sum show as one sum ('paid $4,000 so far'); a quarter's row has date, amount, status, never an even share nobody paid.  
REVIEWER'S FIX: 'Pay $945 by January 15, 2027' as the paycheck family's headline would hide the cheaper way the code found: keep that advice.  
MUST STAND: design log 'Ask before saying behind (Estimated payments)' (2026-11-26): the question, chips, 'Saved: nothing withheld this year.' with Undo, 'You said no tax was taken out. Change'; ASK stays exported, the condition unchanged (job j01 imports it). 'Last year's return' and 'What paying late costs' are pinned. Counts (260 words, 15 figures) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Ask before saying behind (Estimated payments)' 2026-11-26; 'ug-g2: Withholding check says what to do first' 2026-11-26.

Risk: Ten headline cases, each a tested sentence: change words case by case, never the case logic. Job j01 reads this page's ASK and condition.

### j15  Goals: one sentence first, shorter rows

Pages: goals/goals. Findings: p5-goals-no-answer, p5-goals-row-dense, p5-tiles-orphans. Severity 3. Files: modules/goals/goals/** plus new tests.

FINDING p5-goals-no-answer, p5-goals-row-dense, p5-tiles-orphans (severity 3; read each in full in $SP/uxr/r1/p5/findings.md and result.json by its id, pictures in $SP/uxr/r1/p5/shots/).  
TODAY: With goals on file: three tiles ('Goals 4 / none reached yet', 'Saved so far', 'Needed each month $3,287 / you are putting in $950') and no sentence; the reader subtracts to learn they are $2,337 short. A row has pills ('behind', 'must have', 'check account') and '$11,500 of $20,000 · by 6/30/2027 · needs $1,189 a month; you put in $400 · in Ally savings', then 'What it costs: ... ›' and 'Edit ›'. A goal with no date shows '$0 Needed each month'.  
WHAT TO BUILD  
1. First, one sentence that is the answer: how far short of all goals the monthly saving is, or every goal on track, or all reached; true for one goal, many, no date (say what to add, never '$0'), nothing put in, saving equal to the need. It uses the rule the Dashboard uses.  
2. Tiles only where they add to the sentence; none a bare count.  
3. A row is two short lines: saved of what by when, then needs against what goes in (the owner's wording). Pills do not wrap the title at 320 and 390 px; 'must have', the account and the cost link stay on the page, none lost.  
4. The row stays one tap to its form; the empty plan stays as now.  
REVIEWER'S FIX: 'Closing the gap takes Prioritizer' names a page where a reason belongs: say what to do, link the page by its screen name.  
MUST STAND: Owner chose A, '2026-09-15 Expenses and Goals, round 16': F1 form folded once goals exist, 'Edit ›' rows, green confirmations; F2 'needs $1,993 a month; you put in $200'; F3 the name in the warning opens its form, 'Tap it to pick another.', the 'check account' pill. Guide: '+ Add another goal' and 'Add goal' keep their names. 'Chance of reaching each goal' is pinned. A goal is 'by' a date (2026-11-26). Undo on remove. The 21 figures in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Expenses and Goals, round 16 (phone)', F1, F2 ('needs $1,993 a month; you put in $200'), F3 (tap the name, 'check account' pill).

Risk: Goals is a guide step and other pages read its on-track rule ('Goals and dots tell the truth', 2026-11-26): no new sum.

### j16  Policies and two more: what is missing, in words

Pages: insurance/policies, insurance/property, insurance/cash-value. Findings: p10-07, p10-08, p10-09, p10-05, p10-11, p10-15, p10-16. Severity 3. Files: modules/insurance/policies/**, modules/insurance/property/**, modules/insurance/cash-value/** plus new tests.

FINDING p10-07, p10-08, p10-09, p10-05, p10-11, p10-15, p10-16 (severity 3; read each in full in $SP/uxr/r1/p10/findings.md and result.json by its id, pictures in $SP/uxr/r1/p10/shots/).  
TODAY: Policies shows tiles like '$0 / Bo: life insurance / disability $3,000 a month' and ends with 'What the policies are for', bare page names. Auto, home, umbrella draws checks with emoji, lists 'An umbrella policy of $1,000,000' (a suggestion) like a failed check and has two 'Go there ›' links. Cash-value model shows 'Earned so far ? / enter the years paid below' and an open fold of eight boxes with 'in-force illustration' and 'surrender value'.  
WHAT TO BUILD  
1. Policies leads with one sentence on who has which cover and who has none ('Ana has life cover, Bo has income cover; Bo has no life cover'); a line per kind of protection, 'none' in words, premiums quiet; one adult, a couple, no policies, one kind.  
2. Auto, home, umbrella: a real gap is amber by the app's own pill or dot, a suggestion reads as one ('Worth adding: ...'), no emoji carries meaning; each link says what it does ('Add the home policy ›'), opening Policies with that kind chosen if Policies can be opened that way today.  
3. Cash-value model: no '?' tile; while the years paid are missing it asks for that one figure and says what it will then show; the comparison's boxes in a shut part of core/ui/more.js, with a title and a status the first-view check allows (today's fold is hand-written); plain words for the two terms, with where to find them.  
4. All three end with 'More on this' as question rows naming the page; one filled button on each first view.  
REVIEWER'S FIX: renaming 'Cash-value model' is the owner's; rules inside more.js or qa/ are not yours.  
MUST STAND: design log 'Policies: three boxes, then Add' (2026-11-26); the guide's 'tap Add this policy'; saves, green lines, Undo. Auto, home, umbrella's counts (170 words; 110 empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Policies: three boxes, then Add' 2026-11-26; 'Folds written by hand, drawn by the helper' 2026-11-26.

Risk: Policies is a guide step and feeds Life insurance needs and Disability: only its summary and closing card change. Keep the three pages in three commits.

### j17  Allocation, Stocks by age: your mix against the target

Pages: investments/allocation, investments/glide-path. Findings: p6-allocation-words, p6-hero-walls, p6-jargon, p6-glide-chart, p6-glide-link-target. Severity 3. Files: modules/investments/allocation/**, modules/investments/glide-path/** plus new tests.

FINDING p6-allocation-words, p6-hero-walls, p6-jargon, p6-glide-chart, p6-glide-link-target (severity 3; read each in full in $SP/uxr/r1/p6/findings.md and result.json by its id, pictures in $SP/uxr/r1/p6/shots/).  
TODAY: Allocation: '4 kinds of investment have drifted too far from your target' over six lines and a note on 'the 5/25 rule'; rows read 'US stocks [off target] 58% of 50% / $513,000 held; trim $73,250 to match'. Stocks by age marks where the person is with a small red square, explained only by 'Red: where you are now'; red means bad in this app; its blank state links 'People page' in running text.  
WHAT TO BUILD  
1. Rows say both numbers with names ('58% now, aiming for 50%'), a pill for the direction ('too much', 'too little', on track in green) and the amount to move in plain words; no target, not held, a tie, a single kind read right.  
2. First card: headline and one idea of about 25 words whose total agrees with the rows; the flagging rule in a shut part of core/ui/more.js, with a title and a status the first-view check allows; one quiet way on to Rebalance by its screen name.  
3. Stocks by age: the person's mark in the accent colour (amber only where the code flags the gap), said in words by the chart ('you: 90% in stocks, 20 points above your plan's path'); the legend no longer says red.  
4. Before holdings exist the figures are called a typical path; the way to People is a 44 px verb button.  
REVIEWER'S FIX: the axis is fixed already (design log 'Round steps on a chart's side', 2026-11-26); a labelled dot needs modules/retirement/charts.js: shared, not yours.  
MUST STAND: 'Your target mix' and 'Mix by account' are pinned; saving a target keeps its green line; holdings/first.js read only. Stocks by age's counts (110 words, 2 figures empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Round steps on a chart's side' 2026-11-26; 'uf-f3 item 6: Rebalance' 2026-11-26.

Risk: Amber only where the code flags a gap. Rebalance reads the same drift rule: do not restate it in new numbers.

### j18  Holdings: the total once, an add that says what is missing

Pages: investments/holdings. Findings: p6-holdings-first-view, p6-holdings-add-errors. Severity 3. Files: modules/investments/holdings/** plus new tests.

FINDING p6-holdings-first-view, p6-holdings-add-errors (severity 3; read each in full in $SP/uxr/r1/p6/findings.md and result.json by its id, pictures in $SP/uxr/r1/p6/shots/).  
TODAY: '$969,500 invested' and then the tile 'Worth $969,500' again; 'Gain' breaks '+$230,600' over two lines; 'Paid / cost basis'. An account reads '... $151,050 in 4 holdings · Net worth balance $151,000' with no word on the difference. The reviewer tapped 'Add holding' on an empty form and saw only a focus ring on 'Pick the account'.  
WHAT TO BUILD  
1. The total once: tiles add to the headline (paid, gain, in stocks), one line each at 320 and 390 px through ui.stat as it is, labels in plain words ('What you paid').  
2. When holdings and the Net worth balance differ by more than a small share, one plain line says which figure the plan uses and where to change it; a one-tap fix only if that save exists today.  
3. A failed add says what is missing at the form, heading in sight: no account, no symbol, no shares, all three. One account only: already chosen.  
4. After an add the green line and new row are in sight; a holding without a kind says so there with the way to pick it. States: no accounts, one, many, an empty account, a loss.  
REVIEWER'S FIX: check the empty-form case in code first (the boxes are marked required); changing ui.stat is core/.  
MUST STAND: design log 'Investment pages: the first step by what is missing' (2026-11-26); button names; Undo on remove; 'Import a positions file' is pinned; first.js in this folder is read by other investment pages: change nothing they rely on.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Investment pages: the first step by what is missing' 2026-11-26; 'A tile that says its answer twice' 2026-11-26.

Risk: Every investment page reads what Holdings stores: words and layout only. Which of two balances the plan uses must be checked in the Net worth code.

### j19  Gifting, Digital assets, Expected inheritance: form first

Pages: estate/gifting, estate/digital, estate/inheritance. Findings: p10-05, p10-10, p10-15. Severity 3. Files: modules/estate/gifting/**, modules/estate/digital/**, modules/estate/inheritance/** plus new tests.

FINDING p10-05, p10-10, p10-15 (severity 3; read each in full in $SP/uxr/r1/p10/findings.md and result.json by its id, pictures in $SP/uxr/r1/p10/shots/).  
TODAY: Gifting at 320 px is a heading and 14 lines ('... Form 709 ... lifetime exemption ...'): no box, no button. Digital assets puts 'Start here' with three steps and a tip between heading and 'What kind'; Expected inheritance has 55 words and six boxes with Notes showing; Add is far below.  
WHAT TO BUILD  
1. First card: heading and at most two short sentences a person can act on (Gifting: how much a year per person and as a couple without paperwork, from compute.js); the other rules in a shut part of core/ui/more.js, with a title and a status the first-view check allows; no advice lost.  
2. Empty list: the form open at its first boxes, its filled Add on the first screen at 390 px (Digital assets: kind and which one; Expected inheritance: from whom, how much, when); other boxes under 'More details (optional)'.  
3. With items: the form behind '+ Add another ...', the list leads; saves and removes confirm, removes with Undo.  
4. Digital assets' three steps stay, below the form or one tap away; the tip is the chosen kind's.  
REVIEWER'S FIX: its fold names are not yours; hero helper and qa check are core/ and qa/.  
MUST STAND: 'Notes (never a password)'; docs/OPTIONAL.md R20 'an empty list keeps the form open at its first five boxes (owner, 2026-09-15)'; design log 'Remove with Undo, everywhere' (2026-11-26). Counts (Gifting 6 boxes, 130 words empty; Digital assets 170; Expected inheritance 130) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Net worth, round 4' F3 (nothing on file keeps the form open), the source of docs/OPTIONAL.md R20.

Risk: Gifting's limits are the year's law in compute.js: read them from there. Keep the three pages in three commits.

### j20  How long to plan for, Healthcare before 65: answer first

Pages: retirement/longevity, retirement/healthcare. Findings: p7-longevity-jargon-length, p7-healthcare-intro, p7-hero-longtext. Severity 3. Files: modules/retirement/longevity/**, modules/retirement/healthcare/** plus new tests.

FINDING p7-longevity-jargon-length, p7-healthcare-intro, p7-hero-longtext (severity 3; read each in full in $SP/uxr/r1/p7/findings.md and result.json by its id, pictures in $SP/uxr/r1/p7/shots/).  
TODAY: How long to plan for leads with its answer and 'Plan to 2064 instead of 2062' but then gives a card per person ('Life expectancy 83', '1 in 10 reach 95', five bars, 'Sex: not said / female / male', 'Health') before 'At least one of Pat and Lee', the figure the plan uses. Healthcare before 65 opens with 'Before Medicare' and three sentences on the marketplace and a cliff; only below 'In your plan no one needs marketplace coverage'.  
WHAT TO BUILD  
1. How long to plan for: after the answer a couple reads 'at least one of you' before any one person; each person's chances in a shut part of core/ui/more.js, with a title and a status the first-view check allows; a single person sees theirs at once.  
2. 'Life expectancy' in plain words (the average: half live longer); sex and health a quiet choice with why they matter; a choice saves with a green line naming the new answer.  
3. Healthcare before 65: first this household's answer: who needs cover before 65, how long, about what a year, or that no one does and why; the explainer and cliff after, short. Single, one of two under 65, both over, early retiree, no birth dates (what to add first).  
4. One filled button on each first view.  
REVIEWER'S FIX: the filled 'Plan to 2064 instead of 2062' is there already (design log 'uf-f3 item 3: Longevity', 2026-11-26). Page names stay; the heading inside may say the answer.  
MUST STAND: that entry and 'Retirement pages that cannot answer yet: one block, one button, a checklist' (2026-11-26); the cliff's figures are the year's law: move, do not reword. Counts (250 words, 15 figures, 4 boxes; Healthcare 130 empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'uf-f3 item 3: Longevity (p7-longevity-contradict)' 2026-11-26.

Risk: A landing batch edits insurance/health, the sister page: keep the two pages' words for the same cost alike.

### j21  Tax, year by year, Bracket explorer: a plain first card

Pages: taxes/projection, taxes/brackets. Findings: p9-projection-dev-notice, p9-hero-density-everywhere, p9-projection-rows, p9-brackets-length. Severity 3. Files: modules/taxes/projection/**, modules/taxes/brackets/** plus new tests.

FINDING p9-projection-dev-notice, p9-hero-density-everywhere, p9-projection-rows, p9-brackets-length (severity 3; read each in full in $SP/uxr/r1/p9/findings.md and result.json by its id, pictures in $SP/uxr/r1/p9/shots/).  
TODAY: Tax, year by year: 'The projection pages still use the flat 15% setting, which comes to $170,917 over the same years; switch Will the money last? to the federal brackets to use these figures.' and a tile 'Flat setting would say', with no way to switch. Rows read '$20,283 ordinary · $34,800 Social Security ($29,580 taxed) · ...'. Bracket explorer: 'You are in the 22% bracket' over 40 words and four tiles.  
WHAT TO BUILD  
1. Say the difference in a person's words: the retirement pages take one flat rate on withdrawals, $X over these years; at the real rates $Y; and give one verb button to where the switch is, 'Work out tax at the real rates' on Withdrawal order. Already on real rates: notice and tile gone.  
2. No tile repeats the notice; years per bracket is a short value with its sentence.  
3. A row leads with year, ages and tax; its split in plain words ('pay and withdrawals', never 'ordinary') under it or one tap away; three short lines at most at 390 px.  
4. Bracket explorer: headline, one sentence of about 25 words on what the next dollars cost, two tiles; the others in a shut part of core/ui/more.js, with a title and a status the first-view check allows; slices and list keep every figure.  
REVIEWER'S FIX: a switch button here would be a second home for a save Withdrawal order owns: send the person there.  
MUST STAND: 'Gains you could take tax-free' (GAINS_TITLE) is pinned; the notice's words are in compute.js notes: stored digests are met with a words-back helper; what-if chips save nothing; the words 'more than the bracket: benefits or gains get pulled along' stay (job j02 quotes them). Counts (Bracket explorer 270 words, 60 figures, 7 tiles) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Information is quiet' 2026-11-26; 'Will the money last?: the age in the answer, one sentence in months, and chips that try a figure without saving' 2026-11-26.

Risk: Find who reads the compute.js notes by their words before rewording. Points at a button job j13 keeps by name.

### j22  Categorize, Ledger: one filled button, one sentence

Pages: transactions/categorize, transactions/ledger. Findings: p11-categorize-filled-ok, p11-ledger-tiles, p11-cents-mixed. Severity 3. Files: modules/transactions/categorize/**, modules/transactions/ledger/** plus new tests.

FINDING p11-categorize-filled-ok, p11-ledger-tiles, p11-cents-mixed (severity 3; read each in full in $SP/uxr/r1/p11/findings.md and result.json by its id, pictures in $SP/uxr/r1/p11/shots/).  
TODAY: Categorize with eight payees shows nine filled buttons: 'File all 8 suggested' and a filled 'OK' per row. Ledger opens with tiles 'Money in / all time', 'Money out / transfers between your accounts not counted ...', 'Kept / 132 transactions, 12 uncategorized', the 'Showing: ...' row, then '12 transactions have no category yet.': the count told three times, 'all time' for six months.  
WHAT TO BUILD  
1. Categorize: one filled button on a screen, 'File all N suggested' while suggestions exist; a row's button is outlined and says what it does. No suggestions left: the next most useful action is filled; nothing to file: say so and where to go.  
2. Saves confirm with the owner's line and Undo; filing all with the count and Undo.  
3. Ledger's totals stay first (the owner's), read as one sentence: since when, in, out, kept, and that moves between own accounts are left out; the real span replaces 'all time'; follows a set filter; no transactions.  
4. Lines without a category are counted once on the first view, filing them one tap away. Single transactions show cents, totals whole dollars.  
REVIEWER'S FIX: chips in place of the select are your call if the row gets shorter; new words for 'file' are the owner's.  
MUST STAND: Owner chose A, '2026-09-15 Transactions, round 18': F1 totals first, filters behind the 'Showing: ...' row that stays open while a filter is set; F2 uncategorised: pill only; F3 '2 transactions' / '1 transaction'. Owner chose A, '2026-09-16 Pass 3, round 3': 'Kroger Dayton filed under Groceries (2 transactions).' The guide's Categorize step stays a few taps.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Transactions, round 18 (Ledger, Categorise, Where the money goes; phone)', F1, F2, F3. Owner chose: A, '2026-09-16 Pass 3, round 3' (the 'filed under' confirmation).

Risk: The word 'filed' and both page names are the owner's: touch neither.

### j23  Scenario compare, Advisor's plan: a short start

Pages: scenarios/compare, scenarios/advisor-plan. Findings: p12-06, p12-11, p12-08, p12-14, p12-19. Severity 3. Files: modules/scenarios/compare/**, modules/scenarios/advisor-plan/** plus new tests.

FINDING p12-06, p12-11, p12-08, p12-14, p12-19 (severity 3; read each in full in $SP/uxr/r1/p12/findings.md and result.json by its id, pictures in $SP/uxr/r1/p12/shots/).  
TODAY: Scenario compare: a 45-word paragraph, chips ('+ Retire 3 years earlier' ...), a separate card holding only '+ Make your own', bare names under 'More on this', and a 55-word caption on the result ('... The chance is rounded to the nearest 5. ...'). Advisor's plan: 65 words with 'same engine' and about twelve empty boxes with 'yours: 65'; 2,513 px, no filled button in sight.  
WHAT TO BUILD  
1. Scenario compare's first card: one or two short sentences (a change on a copy; the plan changes only on 'Make this my plan'), the chips, and making your own as one more choice in the row.  
2. A new what-if's green line sits with its result; the caption is one sentence, the rest in a shut part of core/ui/more.js, with a title and a status the first-view check allows; one what-if, several, a tie with the plan, a plan that cannot run.  
3. Advisor's plan: plain sentences, no 'engine'; first the few figures a report always gives (see ADVISOR_LEVERS in its compute.js) with the filled button on the first screen; the rest under 'More details (optional)'; the person's own figure stays as a hint.  
4. Both gates use modules/retirement/needs.js (imported, not edited), one verb button; 'More on this' rows ask a question.  
REVIEWER'S FIX: matching the names ('Compare what-ifs') is a rename: the owner's; keep 'Make this my plan'.  
MUST STAND: 'Make this my plan' with its green line and way back; Edit, Remove with Undo; compare/compute.js exports keep their shape (Advisor's plan, Goal seek and Stress tests read them). Advisor's plan's counts (210 words, 16 boxes; 110 empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'One short name for the required withdrawal step; twin titles told apart; a what-if's kept typing' 2026-11-26.

Risk: 'Make this my plan' rewrites the real plan: its confirmation and way back must not weaken.

### j24  Job offer compare: three boxes, then the rest

Pages: career/offer-compare. Findings: p5-offer-first-view, p5-hero-long. Severity 3. Files: modules/career/offer-compare/** plus new tests.

FINDING p5-offer-first-view, p5-hero-long (severity 3; read each in full in $SP/uxr/r1/p5/findings.md and result.json by its id, pictures in $SP/uxr/r1/p5/shots/).  
TODAY: A seven-line intro ('Put your job now next to up to three offers. ...'), two hand-written folds ('Your job now: the first year $83,120 kept', 'Your job now: the figures'), then 'An offer' with ten or more boxes: 2,893 px; the comparison is never seen first.  
WHAT TO BUILD  
1. No offer yet: one line on what the person keeps a year now, and an offer asked in three boxes (whose, salary, bonus) with the filled add button on the first screen; the rest under 'More details (optional)'.  
2. With an offer: the headline is the comparison (which pays more after tax, by how much a year); wins, loses, ties, two or three offers (name the best); the form behind '+ Add another offer'.  
3. Job-now figures and the working are shut parts of core/ui/more.js with titles and statuses the first-view check allows; none hand-written; a part says when it holds a changed figure.  
4. A couple says whose job; no job on file: what to add first, one button.  
REVIEWER'S FIX: check in compute.js which boxes the comparison needs before choosing the three.  
MUST STAND: saves with green lines; remove an offer with Undo; docs/OPTIONAL.md R20; design log 'Folds written by hand, drawn by the helper' (2026-11-26). Counts (330 words, 18 boxes) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Net worth, round 4' F3 (nothing on file keeps the form open), the source of docs/OPTIONAL.md R20.

Risk: A headline that says one job pays more is advice: the code's after-tax comparison, saying what it leaves out. No typed figure hidden without its part saying so.

### j25  Human capital, Salary and raises: an answer sentence

Pages: career/human-capital, career/salary. Findings: p5-human-capital-jargon, p5-hero-long, p5-career-pages-answer, p5-tiles-orphans. Severity 3. Files: modules/career/human-capital/**, modules/career/salary/** plus new tests.

FINDING p5-human-capital-jargon, p5-hero-long, p5-career-pages-answer, p5-tiles-orphans (severity 3; read each in full in $SP/uxr/r1/p5/findings.md and result.json by its id, pictures in $SP/uxr/r1/p5/shots/).  
TODAY: Human capital has no sentence: tiles 'Your future pay, in today's dollars' and 'Of everything you have 95% / is pay still to come', a row ending '... its future pay is reduced by 6.0% for each year away, to give its value today.'; empty-state buttons 'Income' and 'People'. Salary and raises: 'Your pay ahead' over a long intro, tiles 'Pay a year now' and 'Still to come before retiring', bare names under 'More on this'.  
WHAT TO BUILD  
1. Each opens with one sentence a person can repeat: what the pay still to come is worth today and its share of everything; what pay is now and grows to in today's money. One earner, two, near retiring, retired (say so, no zeros), nothing typed.  
2. Tiles: a short label and a line that finishes a thought ('95% of what you have is pay not yet earned'), level at 390 px.  
3. The discount for an average or uneven job shows as a result on the row ('worth $X today'); rate and reason in the part on how this is worked out.  
4. Empty states: one filled verb button ('Add your pay'), the other a quiet link; 'More on this' rows ask a question.  
REVIEWER'S FIX: renaming 'Human capital' is the owner's; the heading inside may say the answer.  
MUST STAND: 'How steady is each job?' is pinned, its status names who differs ('Bo: uneven', design log 2026-11-27); amber lines on missing life insurance; what-ifs keep their save. Counts (290 words, 13 figures; Salary 450, 37, 6 tiles) in tests/first-view.known.json only go down: fold, do not delete the raise table.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Whose job is uneven (Future pay)' 2026-11-27; 'Folds written by hand, drawn by the helper' 2026-11-26.

Risk: Salary and raises has the largest first view on file: cut by folding, never by dropping what a person came for.

### j26  Social Security: a short first card

Pages: retirement/social-security. Findings: p8-ss-editor-first-view, p8-empty-wordy-hero. Severity 3. Files: modules/retirement/social-security/** plus new tests.

FINDING p8-ss-editor-first-view, p8-empty-wordy-hero (severity 3; read each in full in $SP/uxr/r1/p8/findings.md and result.json by its id, pictures in $SP/uxr/r1/p8/shots/).  
TODAY: '$58,656 a year from Social Security' over seven lines ('In today's dollars, at the claiming ages chosen below. ...' plus top-up and survivor sentences); the first person's part open with five claiming-age rows, a paste box and a select cut off at 'keep earning about the same until I re'. A person with nothing yet is a shut row that does not say money is missing.  
WHAT TO BUILD  
1. Under the headline one line: each person's monthly amount and starting age; survivor and top-up sentences below the people or in a shut part of core/ui/more.js, with a title and a status the first-view check allows.  
2. A person with no figure says so on the shut row in an allowed spelling ('not set yet'); one tap opens the form at the amount box.  
3. No select choice is cut off at 320 or 390 px: shorten the words here (the select is core/).  
4. States: one person, a couple, one missing, 'will not get it' saved elsewhere (said, with the way to change it), an earnings record on file.  
REVIEWER'S FIX: wrong: 'collapse every person row' goes against the owner's choice.  
MUST STAND: Owner chose A, '2026-09-16 Pass 4 round 1 (retirement pages)' F4: one fold per person, the first open, the one just saved stays open, green Saved (docs/OPTIONAL.md R9 row 10). Design log 'Social Security leads with the simplest way' (2026-11-26). The guide's '... then tap Save.'; boxes and save unchanged. Counts (230 words, 19 figures, 2 boxes) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-16 Pass 4 round 1 (retirement pages)', F4 (one fold per person, first open, the one just saved stays open; green Saved).

Risk: Every retirement page counts these figures and several link here: the form's boxes, names and save stay as they are.

### j27  HSA and FSA: a choice first, Save in sight

Pages: taxes/hsa-fsa. Findings: p9-hsa-form-first, p9-hsa-save-form. Severity 3. Files: modules/taxes/hsa-fsa/** plus new tests.

FINDING p9-hsa-form-first, p9-hsa-save-form (severity 3; read each in full in $SP/uxr/r1/p9/findings.md and result.json by its id, pictures in $SP/uxr/r1/p9/shots/).  
TODAY: 'An HSA can cut your tax three ways', then 'The figures: not set yet' open with two selects ('Health plan for the HSA', 'Who the plan covers') and two money boxes; Save below the first screen. After a save the answer shows ('You could put $1,400 more in your HSA this year and save about $445 of tax') but the form stays open under it.  
WHAT TO BUILD  
1. Nothing typed: one question first, by chips (a plan that allows an HSA for one person, for a family, no, not sure), then one box for what goes in this year with the limit as help; Save on the first screen at 390 px; the rest under 'More details (optional)'.  
2. 'No' and 'not sure' get a written sentence each; an FSA-only household reads right.  
3. After Save the answer leads and the figures fold to a row that says they are set; the green line still names the new answer.  
4. States: single, couple, 55 or over (the extra amount in plain words), at the limit, over it (a warning).  
REVIEWER'S FIX: limits come from compute.js, never from the review's text ('up to $4,400').  
MUST STAND: 'The figures' and its statuses ('not set yet', 'set by you'); the green 'Saved.' with Undo; a chip does not look applied before Save ('A chosen chip is a tint', 2026-11-26). Counts (4 boxes; 130 words empty) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: '2026-11-12 Simple first' (chips or presets before an exact box); 'A chosen chip is a tint, not a second filled button' 2026-11-26.

Risk: The yearly limits are law in compute.js. A chip is a save or it is not: never look applied before Save.

### j28  Estate documents, Beneficiary audit, Legacy goals: labels

Pages: estate/documents, estate/beneficiaries, estate/legacy. Findings: p10-12, p10-11, p10-05, p10-16. Severity 3. Files: modules/estate/documents/**, modules/estate/beneficiaries/**, modules/estate/legacy/** plus new tests.

FINDING p10-12, p10-11, p10-05, p10-16 (severity 3; read each in full in $SP/uxr/r1/p10/findings.md and result.json by its id, pictures in $SP/uxr/r1/p10/shots/).  
TODAY: Estate documents for one adult lists 'Will: You' and 'Financial power of attorney: You' under 'For the household' after four sentences. Beneficiary audit has an empty square before each account with no word on what a tick means. Legacy goals ends with bare page names.  
WHAT TO BUILD  
1. Papers named as people say them: 'Your will', 'Ruth's will'; the household heading holds only what is the household's (a guardian); one adult, a couple, children, nobody on file.  
2. Estate documents' intro: two short sentences, the rest in a shut part of core/ui/more.js, with a title and a status the first-view check allows.  
3. Beneficiary audit says in one line what the square means (checked who is named on that form); each square has a spoken name ('Mark <account> as checked'); a tick confirms itself and can be undone.  
4. Legacy goals and Estate documents end with question rows naming the page; one filled button on each first view.  
REVIEWER'S FIX: a rule inside more.js is not this job.  
MUST STAND: the guide's steps: boxes 'Status' and 'Where the original is kept' and both Save buttons keep their names; 'Who gets what' is pinned; 'Tap the square beside a paper to mark it signed' stays true. Counts (Estate documents 370 words, 280 empty; Legacy goals 3 boxes) in tests/first-view.known.json only go down.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'A long intro is one sentence on a phone (p13-hero-size)' 2026-11-26: fold an intro only where it saves two lines at 390 px.

Risk: Two of the three are guide steps: the taps the guide names still work in order. 'You' is how a nameless adult is stored: the label must read right once a name is typed.

### j29  Check a statement, Statement reader: shorter, fits 320

Pages: transactions/reconcile, transactions/statements. Findings: p11-reconcile-form, p11-statements-nohelper. Severity 3. Files: modules/transactions/reconcile/**, modules/transactions/statements/** plus new tests.

FINDING p11-reconcile-form, p11-statements-nohelper (severity 3; read each in full in $SP/uxr/r1/p11/findings.md and result.json by its id, pictures in $SP/uxr/r1/p11/shots/).  
TODAY: Check a statement: 45 words, then Account, two dates, two balances and two ticks each reading 'This balance was below zero (overdrawn)' above a lone box, plus help 'often called Ending balance' under 'Ending balance'. Statement reader on a phone with no computer behind it shows 'AI unreachable: only PDFs with real text can be read', 'This page needs your computer ...' and the three steps anyway; at 320 px it scrolls sideways (353 px).  
WHAT TO BUILD  
1. Check a statement: one sentence, the four things a statement shows; below zero by a minus sign or one tick on its words' row; no help repeating a label; the result leads: matches, or off by how much and where to look.  
2. States: no account (one button), one account (chosen), no transactions in the span, match, difference, overdrawn.  
3. Statement reader without what it needs: one plain line and one filled button to what works here (Import, by its screen name); steps not drawn as if they worked. With it: as the owner chose.  
4. No sideways scroll at 320 px; adding an account is a 44 px verb button.  
REVIEWER'S FIX: keep PC and helper wording to the least needed (the household's view, 2026-11-06).  
MUST STAND: Owner chose A, '2026-09-15 Pass 2, round 8: Statement reader': F2 'Choose a PDF or picture' and 'Take a photo' with the file name beside; F3 disabled until a file is picked, 'Reading... this takes a minute or two for a photo'. The overdrawn tick keeps working for plans that use it; modules/ai/health.js is not edited. Statement reader's 130 empty words in tests/first-view.known.json only go down.

Owner's lines and earlier rules: Owner chose: A, '2026-09-15 Pass 2, round 8: Statement reader (new)', F1, F2, F3. Also 'ug-g1: Which account a bank file is from' 2026-11-26.

Risk: A minus sign changes what the balance box accepts: test the check's sum both ways.

### j30  Asset location, Dividends: plain tax words, names kept

Pages: investments/asset-location, investments/dividends. Findings: p6-jargon, p6-us-lowercase. Severity 3. Files: modules/investments/asset-location/**, modules/investments/dividends/** plus new tests.

FINDING p6-jargon, p6-us-lowercase (severity 3; read each in full in $SP/uxr/r1/p6/findings.md and result.json by its id, pictures in $SP/uxr/r1/p6/shots/).  
TODAY: 'Sell $51,100 of bonds and buy us stocks for the same amount, inside Brokerage.'; 'Ideal: Not classified yet 100%'; '15% on stock dividends taxed at the lower rate (qualified on your 1099)', 'non-qualified dividends', 'foreign tax credit'. Dividends says to 'type that under Qualified dividends and the rest under Other income taxed at regular rates' on the Federal estimate page.  
WHAT TO BUILD  
1. Kinds keep their names as written ('US stocks'), inside sentences too.  
2. An account whose holdings have no kind shows no 'ideal' mix: it names the holding and gives the tap to Holdings.  
3. Asset location's first card: headline and one idea of about 25 words (model: 'Moving two funds between accounts could save about $155 a year in tax', the code's figures); rates and rules of thumb in a shut part of core/ui/more.js, with a title and a status the first-view check allows; a tax word in plain words at first use, the form's word once.  
4. Dividends: a button to the box on the other page, by its screen name, with the two amounts to type. States: one account (nothing to move), all in retirement accounts, a tie, nothing invested, no dividends.  
REVIEWER'S FIX: a tap-to-explain helper is core/ui.  
MUST STAND: Federal estimate's box names are quoted as they read there; design log 'Investment pages: the first step by what is missing' (2026-11-26); holdings/first.js read only; amounts stay the code's.

Owner's lines and earlier rules: none found. Earlier rules that stand: 'Investment pages: the first step by what is missing' 2026-11-26.

Risk: A suggested move between accounts is advice with a tax cost: amounts stay the code's. Job j01 may move Federal estimate's boxes: link by that page's own address for the box.

## For the owner

- **p6-page-titles, p7-titles-two-names, p9-nav-titles, p10-06, p12-07, p7-fire-term, p5-human-capital-jargon, p7-healthcare-intro, p12-06, p10-09**: Renaming pages in the menu and top bar (module.js title): the investment, retirement, tax, insurance, estate and scenario names the review lists, among them Human capital, Cash-value model, Scenario compare ('Compare what-ifs'), Healthcare before 65 ('Before Medicare') and the page the review calls FIRE. Severity 2 findings p5-title-vs-hero, p8-hero-title-repeats, p11-titles-mismatch and p13-methods-title ask the same. Why: A page's name in the menu or top bar is the owner's to change. The jobs fix the rest of those pages and leave the names; the proposed names are in each finding.
- **p10-17, p5-form-first-empty**: Folding the add form of an empty list (Policies, Health, Term or permanent, Expected inheritance, Digital assets, Equity compensation) behind a button. Why: It changes a rule of AGENTS.md and docs/OPTIONAL.md R20, 'an empty list keeps the form open at its first five boxes (owner, 2026-09-15)'; Owner chose: A, '2026-09-15 Net worth, round 4' F3. The jobs shorten those forms to their first boxes; Equity compensation already opens at three.
- **p11-file-word**: Replacing 'file' / 'filed' on Categorize and Ledger, and the name 'Sort transactions'. Why: Owner chose: A, '2026-09-16 Pass 3, round 3', fixed the confirmation 'Kroger Dayton filed under Groceries (2 transactions).'; the new name is a rename.
- **p11-two-sorters**: Merging the helper's sorter (Categorizer) into Categorize. Why: It removes a page a person can open today. Its two filled buttons are closed by design log 'A chosen chip is a tint, not a second filled button' (2026-11-26).
- **p13-settings-order**: Reordering Settings and moving 'How much to show' (also severity 2 p13-pages-fold, p13-how-much-show). Why: Owner chose: A, '2026-09-15 Settings, round 6 (phone)' F2 (Plan basics, Pages, Your data, then the folded connection parts) and F1; docs/OPTIONAL.md R9 row 10.
- **p13-dev-pages-reachable**: Sending a person who lands on Docs or Diagnostics by address back to Help. Why: It removes something reachable today and needs core/app.js; the household's view already never lists them (2026-11-06), and the owner chose the Docs picker with 'For you' first (2026-09-15 Docs, round 7).
- **p8-ss-editor-first-view**: Only the part that asks to shut every person's fold on Social Security. Why: Owner chose: A, '2026-09-16 Pass 4 round 1 (retirement pages)' F4 (one fold per person, the first open). The rest is job j26.
- **p13-assump-banner**: Only the part that asks to remove Assumptions' review notice and mark the numbers reviewed when the fold opens. Why: Owner chose: A, '2026-09-15 Assumptions, round 17 (phone)' F2 (review status as a notice; saving is reviewing). The rest is job j04.

## Shared (core, qa, more than three pages, or a kit-wide rule)

- **p9-hero-density-everywhere, p6-hero-walls, p10-05, p5-hero-long**: One rule and helper for a page's first card: a headline that is the answer, one sentence of about 25 words, a warning in development when it runs over (severity 2 p7-hero-longtext and p10-16 ask the same). Why: Needs core/ui and a kit-wide rule, far more than three pages. The page halves are in jobs j01, j07, j08, j12, j14, j16, j17, j19, j21, j24, j25, j28.
- **p6-jargon**: A tap-to-explain helper: a word that opens its Glossary lesson. Why: Needs core/ui. Jobs j07, j12, j17, j30 put plain words on their pages; investments/limits and investments/performance wait for the helper.
- **p10-15**: A check that fails when a usable page has no filled button in its first 844 px. Why: Needs qa/. Jobs j06, j16, j19 give their pages the button; insurance/term-vs-permanent is left.
- **p10-11**: links() in core/ui/more.js asking for a question on every 'More on this' row. Why: Needs core/ui/more.js. Jobs j16, j23, j25, j28 write question rows; insurance/term-vs-permanent is left.
- **p12-04**: The report kit's own first row (the filled 'Print or save as PDF') and the same treatment for Statements and The year in review. Why: modules/reports/report-kit.js is read by fourteen pages. Job j02 moves the row inside its three views without touching the kit.
- **p12-08**: One block for 'this page cannot answer yet' on every gated page of Scenarios and Reports, with one verb button and no second 'Set up my plan' card. Why: More than three pages, and the second card is the shell's. Jobs j02, j10, j23 use modules/retirement/needs.js on theirs.
- **p9-cg-after-add**: Where the screen rests after a save on a long page: at the answer or the new row. Why: Needs core/place.js, which already brings a changed row up when the page got shorter (design log 'After Add or Remove, the changed row, never a blank screen'). Job j08 does the page's half.
- **p11-import-empty-roundtrip**: A short 'add the account' form usable in place on Import, Ledger, Statement reader and Check a statement. Why: A kit piece for more than three pages; today's hand-off to Net worth and back follows the settled one-form pattern.
- **p11-assistant-down**: The words read when the helper does not answer ('On your computer, open Ollama and leave it running, then try again.'). Why: They live in modules/ai/health.js, read by more than three pages; the household's view lists the helper's pages only while it answers.
- **p6-glide-chart**: A labelled dot ('You: 90%') drawn inside a line chart. Why: Needs modules/retirement/charts.js, shared by many pages. Job j17 fixes colour, words and legend without it.

## Not mine (the other builder's folders)

- p5-null-travel: goals/travel
- p5-travel-form-first: goals/travel
- p5-charitable-example: goals/charitable
- p9-filing-status-first-view: taxes/filing-status
- p9-selfemp-order: taxes/self-employment
- p9-selfemp-record: taxes/self-employment
- p5-empty-confident-answers: goals/vehicle, goals/charitable (goals/house is done)
- p5-hero-long: goals/charitable, goals/vehicle (career pages: jobs j24, j25)
- p5-form-first-empty: goals/travel (the Equity compensation part is the owner's)
- p5-remove-native-confirm: goals/travel (every other page is done)
- p9-nav-titles: taxes/filing-status, taxes/documents, taxes/state, taxes/self-employment (other names: the owner's)

## Done

- p5-remove-native-confirm: docs/DESIGN_LOG.md 2026-11-26 'Remove with Undo, everywhere' (ui.removeWithUndo on 43 pages).
- p6-native-confirm: docs/DESIGN_LOG.md 2026-11-26 'Remove with Undo, everywhere' (ui.removeWithUndo on 43 pages).
- p10-02: docs/DESIGN_LOG.md 2026-11-26 'Remove with Undo, everywhere' (ui.removeWithUndo on 43 pages).
- p11-native-confirm: docs/DESIGN_LOG.md 2026-11-26 'Remove with Undo, everywhere' (ui.removeWithUndo on 43 pages).
- p11-categorize-no-undo: docs/DESIGN_LOG.md 2026-11-26 'Remove with Undo, everywhere' (ui.removeWithUndo on 43 pages).
- p5-prioritizer-on-time: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 7: Goal prioritizer'.
- p5-empty-confident-answers: docs/DESIGN_LOG.md 2026-11-26 'Saving for a home: an example is called one' (goals/house).
- p5-side-income-open-12: docs/DESIGN_LOG.md 2026-11-26 'Twelve empty boxes on Side income'; the page is also landing.
- p5-nowhere-next: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p6-next-sibling: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p7-way-on-generic: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p8-next-leaves-retirement: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p9-next-island: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p11-path-next-wrong: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p12-05: docs/DESIGN_LOG.md 2026-11-26 'The way on leads through the topic, then back to the plan by name'.
- p6-empty-hops: docs/DESIGN_LOG.md 2026-11-26 'Investment pages: the first step by what is missing' (modules/investments/holdings/first.js).
- p6-perf-headline: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 5: Performance'.
- p6-limits-blank: docs/DESIGN_LOG.md 2026-11-26 'Contribution limits: no verdict on nothing, the answer first'.
- p6-rebalance-first-view: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 6: Rebalance'.
- p6-backtest-redesign: Built and landing, not in the worktree (named done in the task): investments/backtest.
- p7-annuities-form-first: docs/DESIGN_LOG.md 2026-11-26 'Annuities: two numbers first'.
- p7-empty-prereq-wall: docs/DESIGN_LOG.md 2026-11-26 'Retirement pages that cannot answer yet: one block, one button, a checklist' (modules/retirement/needs.js).
- p8-empty-four-chips: docs/DESIGN_LOG.md 2026-11-26 'Retirement pages that cannot answer yet: one block, one button, a checklist' (modules/retirement/needs.js).
- p7-buckets-zeros: docs/DESIGN_LOG.md 2026-11-26 'uh-h2: Three buckets says its answer first, no buckets or years of $0'.
- p7-buckets-sam-lowbalance: docs/DESIGN_LOG.md 2026-11-26 'uh-h2: Three buckets says its answer first': its own cases for savings that are short or small; the warning is said once.
- p7-cashflow-wall: Built and landing, not in the worktree (named done in the task): retirement/cash-flow (Year by year).
- p7-fire-patlee-headline: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 4: Financial independence'.
- p7-longevity-contradict: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 3: Longevity': the answer and the filled 'Plan to 2064 instead of 2062' come first.
- p8-seq-contradicts: docs/DESIGN_LOG.md 2026-11-26 'uf-f3 item 2: Order of returns'.
- p8-roth-first-view-dense: Built and landing, not in the worktree (named done in the task): retirement/roth-conversions.
- p8-pension-form-first: docs/DESIGN_LOG.md 2026-11-26 'Pensions: people first, four boxes'.
- p8-projection-filled-button-scroll: docs/DESIGN_LOG.md 2026-11-26 'Will the money last?: the age in the answer, one sentence in months, and chips that try a figure without saving'.
- p8-projection-top-notice-above-answer: Will the money last? only: ssRow in modules/retirement/projection/view.js draws the row under the answer. The other three pages are job j09.
- p9-cg-zeros: docs/DESIGN_LOG.md 2026-11-26 'Capital gains before any sale' (the part 'Try a sale first').
- p9-withholding-hero-wall: docs/DESIGN_LOG.md 2026-11-26 'ug-g2: Withholding check says what to do first'.
- p10-01: docs/DESIGN_LOG.md 2026-11-26 'Policies: three boxes, then Add'.
- p10-03: Built and landing, not in the worktree (named done in the task): insurance/health.
- p11-import-account-guess: docs/DESIGN_LOG.md 2026-11-26 'ug-g1: Which account a bank file is from'.
- p12-01: docs/DESIGN_LOG.md 2026-11-26 'Goal seek while it works'.
- p12-02: docs/DESIGN_LOG.md 2026-11-26 'The year in review waits for the basics'.
- p13-where-kept: Built and landing, not in the worktree (named done in the task): the words about where the plan is kept on system/help, system/backups, system/settings.
- p13-erase-copy: docs/DESIGN_LOG.md 2026-11-26 'Erase my plan from this phone, apart from Download'.

## Notes

All 120 findings of severity 3 or 4 have a status. A finding that names several pages can sit in more than one list: its page part in each page's job, its kit-wide, owner's or other-builder's part under shared, owner or notMine, with the part named. Not in the 30 jobs, next in line: Retirement contributions (p7-contributions-ask: say what the plan has before the three-way question; a guide step with a 977-line view; folding the form for retired people runs into R20, the owner's); Glossary (p11-glossary-first-view); Backups and Change log (p13-sandbox-words, with severity 2 p13-backups-empty-next; Backups is also in the landing batch); House down payment (the goals/house part of p5-hero-long, with p5-gray-figure). Roth conversions' row labels stay as the landing batch left them; severity 2 p13-data-line on Settings waits for the landing batch. Between jobs: j01 imports ASK and its condition from taxes/estimated, which j14 edits and keeps; j02 quotes Bracket explorer's next-dollar words, which j21 keeps; j21 points to 'Work out tax at the real rates', which j13 keeps; j04 and j05 start after the landing batch (where the plan is kept). Shared files no job changes: modules/reports/report-kit.js (fourteen pages), modules/retirement/needs.js, modules/retirement/charts.js, modules/ai/health.js. modules/retirement/ss-notice.js is j09's, additions only (retirement/projection's test pins its words). modules/investments/holdings/first.js is in j18's folder and read by j07, j12, j17, j30. Reviewer checked against the code and found wrong: Fees ('cheaper funds' also drops an advisor's fee), Tax report ('settles at 12%'), Pensions ('counts once' only when person and name or amount match), Assumptions (marking reviewed on opening a fold), Social Security (shutting every fold is the owner's), Tax lots and Withdrawal order (parts already built), and fold titles or statuses the first-view check does not allow. Order: j01 to j05 false or contradictory statements; j06 to j11 answers buried or dead actions offered; j12 to j30 first views that are too long, by reach.

## Every severity 3 or 4 finding, one line

- p5-null-travel (severity 4): notMine
- p5-travel-form-first (severity 4): notMine
- p5-remove-native-confirm (severity 4): notMine; done
- p5-prioritizer-on-time (severity 4): done
- p5-empty-confident-answers (severity 4): notMine; done
- p5-goals-no-answer (severity 3): job j15
- p5-goals-row-dense (severity 3): job j15
- p5-side-income-open-12 (severity 4): done
- p5-human-capital-jargon (severity 3): job j25; owner
- p5-hero-long (severity 3): job j24, j25; shared; notMine
- p5-offer-first-view (severity 3): job j24
- p5-charitable-example (severity 3): notMine
- p5-form-first-empty (severity 3): owner; notMine
- p5-nowhere-next (severity 3): done
- p6-next-sibling (severity 4): done
- p6-empty-hops (severity 4): done
- p6-perf-headline (severity 4): done
- p6-fees-headline (severity 3): job j12
- p6-limits-blank (severity 4): done
- p6-rebalance-first-view (severity 4): done
- p6-backtest-redesign (severity 4): done
- p6-tax-lots-redesign (severity 4): job j07
- p6-native-confirm (severity 3): done
- p6-hero-walls (severity 3): job j07, j12, j17; shared
- p6-allocation-words (severity 3): job j17
- p6-holdings-first-view (severity 3): job j18
- p6-holdings-add-errors (severity 3): job j18
- p6-glide-chart (severity 3): job j17; shared
- p6-page-titles (severity 3): owner
- p6-jargon (severity 3): job j07, j12, j17, j30; shared
- p7-annuities-form-first (severity 4): done
- p7-empty-prereq-wall (severity 4): done
- p7-titles-two-names (severity 3): owner
- p7-buckets-zeros (severity 4): done
- p7-buckets-sam-lowbalance (severity 3): done
- p7-cashflow-wall (severity 4): done
- p7-fire-patlee-headline (severity 4): done
- p7-fire-term (severity 3): owner
- p7-longevity-contradict (severity 4): done
- p7-longevity-jargon-length (severity 3): job j20
- p7-historical-notice-above-title (severity 3): job j09
- p7-contributions-ask (severity 3): not in the 30 jobs (see Notes)
- p7-healthcare-intro (severity 3): job j20; owner
- p7-way-on-generic (severity 3): done
- p8-seq-contradicts (severity 4): done
- p8-roth-first-view-dense (severity 4): done
- p8-roth-use-this-one-labels (severity 3): job j09
- p8-pension-form-first (severity 4): done
- p8-pension-double-count (severity 3): job j03
- p8-projection-filled-button-scroll (severity 3): done
- p8-projection-top-notice-above-answer (severity 3): job j09; done
- p8-withdrawal-order-three-notices (severity 3): job j13
- p8-next-leaves-retirement (severity 3): done
- p8-empty-four-chips (severity 3): done
- p8-ss-editor-first-view (severity 3): job j26; owner
- p8-monte-carlo-bare (severity 3): job j09
- p8-strategy-big-number-trap (severity 3): job j09
- p9-cg-zeros (severity 4): done
- p9-cg-after-add (severity 4): job j08; shared
- p9-withholding-hero-wall (severity 4): done
- p9-estimated-hero (severity 3): job j14
- p9-filing-status-first-view (severity 4): notMine
- p9-nav-titles (severity 3): owner; notMine
- p9-next-island (severity 4): done
- p9-overdue-on-nothing (severity 4): job j01
- p9-selfemp-order (severity 3): notMine
- p9-selfemp-record (severity 3): notMine
- p9-hsa-form-first (severity 3): job j27
- p9-projection-dev-notice (severity 3): job j21
- p9-hero-density-everywhere (severity 3): job j01, j08, j14, j21; shared
- p10-01 (severity 4): done
- p10-02 (severity 4): done
- p10-03 (severity 4): done
- p10-04 (severity 4): job j06
- p10-05 (severity 3): job j16, j19, j28; shared
- p10-06 (severity 3): owner
- p10-07 (severity 3): job j16
- p10-08 (severity 3): job j16
- p10-09 (severity 3): job j16; owner
- p10-10 (severity 3): job j19
- p10-11 (severity 3): job j16, j28; shared
- p10-12 (severity 3): job j28
- p10-15 (severity 3): job j06, j16, j19; shared
- p10-17 (severity 3): owner
- p11-import-account-guess (severity 4): done
- p11-categorize-no-undo (severity 4): done
- p11-native-confirm (severity 3): done
- p11-categorize-filled-ok (severity 3): job j22
- p11-path-next-wrong (severity 4): done
- p11-file-word (severity 3): owner
- p11-two-sorters (severity 3): owner
- p11-reconcile-form (severity 3): job j29
- p11-statements-nohelper (severity 3): job j29
- p11-ledger-tiles (severity 3): job j22
- p11-import-empty-roundtrip (severity 3): shared
- p11-assistant-down (severity 3): shared
- p11-glossary-first-view (severity 3): not in the 30 jobs (see Notes)
- p12-01 (severity 4): done
- p12-02 (severity 4): done
- p12-03 (severity 3): job j11
- p12-04 (severity 4): job j02; shared
- p12-05 (severity 4): done
- p12-06 (severity 3): job j23; owner
- p12-07 (severity 3): owner
- p12-08 (severity 3): job j02, j10, j23; shared
- p12-09 (severity 3): job j10
- p12-10 (severity 3): job j02
- p12-11 (severity 3): job j23
- p12-12 (severity 3): job j11
- p13-help-redesign (severity 4): job j05
- p13-where-kept (severity 4): done
- p13-help-done-false (severity 3): job j05
- p13-assump-banner (severity 4): job j04; owner
- p13-assump-answer (severity 4): job j04
- p13-assump-fold-label (severity 3): job j04
- p13-settings-order (severity 3): owner
- p13-settings-pages-list (severity 3): job j05
- p13-erase-copy (severity 3): done
- p13-sandbox-words (severity 3): not in the 30 jobs (see Notes)
- p13-dev-pages-reachable (severity 3): owner
