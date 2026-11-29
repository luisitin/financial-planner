## 2026-11-26  Retirement pages that cannot answer yet: one block, one button, a checklist
Finding: every unfinished retirement page opened with the same 35-word sentence ("a birth date on the People page, your accounts on the Net worth page, and what you will spend in retirement (on the Expenses page, or on the Will the money last? page)") or a bullet list of it, then three or four equal chips ("Add people ›" filled, "Add what you own ›", "Type what you'll spend ›", "Expenses ›"); a newcomer could not tell which came first (reviews p7-empty-prereq-wall, p8-empty-four-chips).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared block in modules/retirement/needs.js (needButtons, needsFirst): a short heading ("First, 3 things", "2 things to go", "1 thing to go"), ONE button for the first thing missing ("Add the people in your home ›", "Add what you own ›", "Add what you'll spend ›", or "Check the birth dates ›"), then the kit's .steps checklist "Who lives here", "What you own", "What you spend": done lines ticked, the first missing line plain (its button is just above), the others quiet links. No separate Expenses chip; the page keeps one line saying what it is for and drops its own list of what is missing. Eleven retirement pages and Check an advisor's plan use it; Will the money last? draws its own steps (track c1's to adopt).
Changed: modules/retirement/needs.js; the not-ready branch of cash-flow, withdrawal-order, roth-conversions, withdrawal-strategy, sequence-risk, buckets, rmd, historical, monte-carlo, annuities views and scenarios/advisor-plan view; their READMEs; tests/uc-c3-empty-pages.test.mjs and the tests that pinned the old chips.
Rule: a page that needs other pages filled in first shows the shared needs block: one button for the first thing only, the rest as a ticked checklist, the same words on every page.
Fix round (critics, 2026-11-29): heading "This page needs 3 things first", then "1 of 3 done"; with one thing left no checklist, only "2 of 3 done" and its button; every line still to do is a link, the highlighted first one too; Stress tests, Goal seek and Financial independence draw it too (Financial independence: one sentence and "Add what you spend ›"); Chance the money lasts and If history repeated itself got a purpose line. Will the money last? itself is track c1's page and keeps its own block.

## 2026-11-26  Contribution limits: no verdict on nothing, the answer first
Finding: a plan with no people and no income opened on two seven-line paragraphs of limits, two blue notices and "You can put up to $7,500 in a Roth IRA directly this year / Under the income limit"; no button on the first view (review p6-limits-blank).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no adult, or an adult with no pay and nothing going in: hero "Add who earns the money to see your room", one line, one filled button ("Add the people in your home ›" / "Add your pay ›"), nothing per person and no Roth verdict. With a plan the hero is the answer ("You have $40,680 of room left this year"; "You can put up to $7,500 in an IRA this year" with no account on file). The general limits, employer notes and the FSA/529/gift figures are one quiet row "3 more limits" (the vocabulary's "N more ..." rather than the reviewer's "Other limits"); the Roth income rules are "How this is worked out" under the verdicts.
Changed: modules/investments/limits/view.js, README, module.test.mjs (parts list), tests/uc-c3-empty-pages.test.mjs.
Rule: a page never gives a verdict that rests on people or income the plan does not have; it asks for the missing piece with one button.
Fix round: the row under the question is "This year's limits" (no limit is shown above it); an adult with no pay reads "Add your pay to see your room" over "Add your pay ›".

## 2026-11-26  Ask before saying "behind" (Estimated payments)
Finding: a retired couple with no withholding typed read "$1,241 behind: pay it now" and "only $0 withheld"; retirees often have tax taken from a pension or an IRA withdrawal, so the confident "overdue" rested on a figure nobody gave (review p9-overdue-on-nothing).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while no withheld figure and no payment is typed, the income is not self-employment alone and payments are needed, the hero is the question "Has any tax been taken out of your income this year?" with one line and two chips: "Yes, I'll type it" (the Federal estimate at its withheld box) and "No, none" (saves the existing withheld 0 / withheldTyped true; no new field). Only after an answer does the page say "behind" or "due"; $0 withheld reads "nothing withheld yet" on Estimated payments and Withholding check. The Federal estimate's own headline is batch ub's.
Changed: modules/taxes/estimated/view.js, modules/taxes/withholding/view.js, their READMEs, tests/uc-c3-empty-pages.test.mjs.
Rule: a page never calls something late or overdue on a figure the person has not given; it asks the one question that settles it, as chips.
Fix round: after "No, none" a quiet line "You said no tax was taken out." with "Change" puts the question back, and the green line has Undo; the penalty hint ("Type last year's total tax ...") waits until the page says estimates are needed.

## 2026-11-26  A forecast with too little to go on says so
Finding: the cash-flow forecast told a freelancer with no bills and no payday "Short on 11/29/2026" (today), tiles "-$6,809 Lowest point", built on two estimated-tax lines; the footnote admitted "0 regular payments found" (review p2-forecast-alarm-on-nothing).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when nothing comes in on a known day, or fewer than three dated items are counted, the hero is "Not enough to go on yet", one line, and two quiet rows "When are you paid? ›" (Income) and "Add your bills ›" (Expenses); the selectors, tiles, chart and dated list wait under "The figures". A forecast with enough items keeps its alarm unchanged (the reviewer's amber hero and separate tax notice are left for a later change: the hero's colour is the kit's).
Changed: modules/cashflow/forecast/view.js (thinForecast), README, tests/uc-c3-empty-pages.test.mjs.
Rule: an alarm needs enough to stand on; below that the page says what it is missing, as rows to where each is typed.
Fix round: too little is now "no pay on a known day, or no bill on one" (the app's own estimated-tax lines are not bills); only the missing thing gets a row ("Your pay is in. Add your bills to see the lows."); pay and one bill give the calm forecast; inside The figures no second headline; the rows are the kit's .steps rows.

## 2026-11-26  Plan health: no grade on too little
Finding: Sam half way through the questions (no spending) read "Needs work: 21 out of 100" with "+25 Retirement on track: We can't tell yet whether your money lasts" right under it (review p1-02).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no score while the plan has no spending (pay alone is not enough) or while two or more parts cannot be measured, each cause counted once (a part waiting on another's ask, and Protection while Retirement is unknown, count with it; Goals left out, since many full plans have none). The hero is "No score yet", one line saying what is missing, one filled button to it; the parts stay one tap away. The yearly review says "The plan's health score: not yet (it needs what you spend)". The score's figures are worked out as before (a new compute field notYet; the existing scored flag unchanged).
Changed: modules/overview/health-score/compute.js (notYet), view.js (notYetWords), README, module.test.mjs (invariance leaves notYet out), modules/reports/annual-review compute.js and view.js, tests/uc-c3-empty-pages.test.mjs.
Rule: a grade is shown only when it rests on the plan's spending and on all but one of the parts it adds up; otherwise "No score yet" with the one step that brings it.
Fix round: parts are counted as the person reads them: Protection waiting on Retirement counts (two "Not scored yet" rows mean no score); a part waiting on another's ask is still not counted twice. Plan summary and the AI helper's fact sheet say "no score yet" whenever the page does. The fold is "The 7 parts".

## 2026-11-26  The year in review waits for the basics
Finding: on an empty plan the yearly review printed "The plan's health today: 0 out of 100 (needs work)" under a filled "Print or save as PDF", three empty sections and a numbered step 1; every sibling report shows a gate instead (review p12-02).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no account and no bank file -> hero "Your year in review", "Your yearly review needs the basics first: your accounts on the Net worth page.", one filled "Add what you own ›" (the verb, not the reviewer's bare "Net worth"); no year chips, no print, no score. With a plan whose health score is not shown yet, the review says "not yet" with the reason instead of the number.
Changed: modules/reports/annual-review/view.js, compute.js (health.notYet), README, tests/uc-c3-empty-pages.test.mjs.
Rule: a report never prints a score or a section of zeros the app itself would not show; an empty report is a gate with one button.
Fix round: one name on screen, the page's title: "Annual review pack", "This review needs the basics first: your accounts on the Net worth page."

## 2026-11-26  Capital gains before any sale
Finding: with no sale typed the page showed four tiles ($0 Long-term, $0 Short-term, $0 Tax, Room at 0%), then "If you sold one more thing" chips, and only then the form; 2,530 px tall (review p9-cg-zeros).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no sale yet (income on file) -> hero "Selling something this year?" with the one useful figure ("You could sell up to $78,180 of gain at 0% tax this year", or that the 0% rate is used up), the sale form open right under it; the tiles and the what-if only once a sale exists; the rates paragraph moves into "How the rates work".
Changed: modules/taxes/capital-gains/view.js, README, tests/uc-c3-empty-pages.test.mjs.
Rule: tiles and what-ifs wait for the thing they measure; before it, the page asks for it and gives the one figure already known.
Fix round: the "If you sold one more thing" calculator stays one quiet tap away before any sale, as "Try a sale first" (nothing saved); the rental help under Cost shows only with a rental in the plan.

## 2026-11-26  Investment pages: the first step by what is missing
Finding: a new phone on Allocation tapped "Add holdings", read on Holdings "First add the account itself ..., then come back", tapped "Add an investment account", and only then reached a box; the dead end said "It needs your holdings first" (review p6-empty-hops).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared helper (modules/investments/holdings/first.js): the line "Start with the account you invest in; then the funds inside it." and one filled button, "Add an investment account ›" (Net worth's add form for an investment) or, with such an account on file, "Type your first fund ›" (Holdings, add form open). Used by Allocation, Dividends, Tax lots and Holdings; Fees, Asset location, Performance and Rebalance can call it (not this track's files).
Changed: modules/investments/holdings/first.js (new), the four views and READMEs, dividends module test, tests/uc-c3-empty-pages.test.mjs.
Rule: an empty page's one button goes to the first box that is actually missing, never to a page that sends you on again.
Fix round: with an investment account in, the line is "Your accounts are in. Now the funds inside them."; Fees, Asset location, Rebalance and Glide path use the same first step.

## 2026-11-26  Pensions: people first, four boxes
Finding: Pensions opened on a nine-box form, with a blank "Whose" list when nobody was in the plan; "Starts at age" said 65 for a 69-year-old (review p8-pension-form-first).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no people -> the standard empty state, "Pensions", one line, one filled "Add who is in your home first ›", no form. With people: name, whose, monthly amount and starts at age on the first view; the other five boxes (rises with prices, stops at age, lump sum, survivor amount, survivor share) behind the kit's "More details (optional)" (the vocabulary's words); the age it starts is the person's age when past 65. H1 "Pensions".
Changed: modules/retirement/pensions/view.js, README, tests/uc-c3-empty-pages.test.mjs.
Rule: a form never opens with a choice that has nothing to choose from; it sends to where that thing is added first.
Fix round: with people, the hero is one line, so "Add pension" is on the first screen; the fold is "Lump sum, survivor and raises (optional)"; with nobody the button is "Add the people in your home ›".

## 2026-11-26  Annuities: two numbers first
Finding: Annuities opened on an eight-box form even for a full plan, its first box a required free-text name ("Fill this in first." stayed after both amounts were typed); the hero promised an answer the page never showed first (review p7-annuities-form-first).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: before any quote, one plain line "Got a quote from an insurer? Type two numbers and see." and only "You pay" and "It pays a month", button "See what it does"; the name (optional, "Quote N" when left empty), insurer, whose life, from age, joint and rises with prices under the kit's "More details (optional)" (the vocabulary's words, not the reviewer's "More about this quote"), shut for a new quote. The explanation moves to "Good to know". With a quote the answer card is the first view and the form waits behind "+ Add another quote".
Changed: modules/retirement/annuities/view.js, README, tests/uc-c3-empty-pages.test.mjs.
Rule: a what-if asks only for the figures that make its answer; naming and fine detail are optional and folded.
Fix round: "Show every box in forms" opens the fold again (the page passes the kit's new moreHeld: false instead of moreOpen: false).

## 2026-11-26  Policies: three boxes, then Add
Finding: Policies showed a twenty-box form first, its one action 1,700 px down, and a required made-up name ("What is it") before the kind (review p10-01).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the Legacy pattern: "What protects you?", one sentence, three boxes ("What kind of insurance?", "Who is covered?", "What does it pay if the worst happens?"), then the filled "Add this policy"; the name (optional, "<kind> for <person>" when empty), which home, insurer, premium, how often, dates, cash value, through work and notes under "More details (optional)", shut for a new policy. The kind stays a list (ten kinds as chips run to four rows at 320 px).
Changed: modules/insurance/policies/view.js, README, tests/uc-c3-empty-pages.test.mjs.
Rule: a form's first view asks only what its answer needs and puts its one button on the first screen; a name is never required when the page can make one.
Fix round: the kind is chips (Life, Disability, Health, Home or renters, Car, Other: Other shows the list); the third box is worded per kind and needed only for life, disability and care, so a car or health policy saves with a premium alone, as before; no "$0 Premiums a year" tile, a row with no premium says "Add what it costs"; "Show every box in forms" opens the fold.

## 2026-11-26  Goal seek while it works
Finding: Goal seek opened on the headline "Checking your plan against bad years..." with "Even in a bad run of years: about ... a month" in the card for seconds, then the headline changed (review p12-01).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the held headline is one calm line "Working out how far each change can go... a few seconds." (same height, so nothing moves when the answer lands); the careful line says "being worked out" in words; the average figure shows at once as before. No skeleton bar (the kit has none; a later batch owns the shared kit).
Changed: modules/scenarios/goal-seek/view.js, README, module.test.mjs (the headline alternative), tests/uc-c3-empty-pages.test.mjs.
Rule: a figure still being worked out is said in words ("being worked out"), never as dots inside a sentence about money.
Fix round: the held headline is "Working out how far each change can go": no dots, two lines like the answer, so nothing moves when it lands.

## 2026-11-26  Saving for a home: an example is called one
Finding: an empty plan got a confident-looking answer built on an invented home ("A $370,000 home ... A month $2,300 ... Cash needed $89,700") under an Income notice, and "$0 set aside" (review p5-empty-confident-answers, the house part; vehicle and giving are another builder's pages).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with nothing saved and no house goal, one box "Price of the home you have in mind" above the figures (leaving it saves the price, as Work it out does), the figures headed by the quiet line "Example, not yours: a $370,000 home", "The figures" shut until then, and "Type what you can save a month to see when you get there." in place of "$0 set aside".
Changed: modules/goals/house/view.js, README, module.test.mjs (the example line; The figures shut while an example), tests/uc-c3-empty-pages.test.mjs.
Rule: figures built on an example say "Example, not yours" above them, with the one box that makes them yours.
Fix round: two boxes, the price and "What you can save a month (optional)", and "Work it out" (no box that saves on leaving); the income tile reads "An example home a month" while it is one; the stale "figures below" line waits until the example is gone.
