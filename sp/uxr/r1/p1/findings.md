# p1: Overview pages audit (round 1) -- running notes
App: commit d36c246, 390x844 phone, sandbox. Households: family (full), new phone (plan null), samMidSetup (almost nothing).
Text of every page x household is in dumps/<household>-<page>.txt ; screenshots in shots/.
Note for whoever continues: core/taps.js swallows a second tap 120-800 ms after one that navigated; pause ~1 s between taps in scripts or Continue looks dead (it is not a bug).

## Raw observations so far (to be turned into findings)
- dashboard/family: "Your plan: step 2 of 8" above the button, and at the foot the fold "Set up your plan: all 6 steps done" -> two step counts for "your plan" on one page.
- dashboard/family: first row's help is 5 lines / 28 words: "After tax, bills and saving. About $58,000 a year builds up in checking, savings and your goals, and $15,800 more goes into retirement." beside "$3,884" (x12 = $46,600, not $58,000: cannot be reconciled by a reader).
- dashboard/samMidSetup: filled button wraps to 2 lines "Continue your plan: Enter what goes out >"; page is 2.6 screens; "Fill in what you skipped" card.
- plan/samMidSetup: "What to do next: Nothing urgent. Keep going as you are." while three rows above say "Not worked out yet: needs your spending." -> confident answer on nothing. Also "All 1 of our guesses >".
- start/new: h1 "Let's build your plan" + "Start here" + "Build my plan" (same thing three times); "Just exploring? Go to the dashboard" vs "Just looking? See a pretend family's plan" (near-synonyms).
- setup Q1 holds four asks (name, who, children, state), Continue at y=953 (below the fold) though the intro says "one at a time".
- setup Q2 ask on empty Continue is good ("Tap the one that fits ... Show me").
- plan/family (shots/family-plan-top.png): row "Your month" squeezes its 28-word sentence into a ~150 px column (8 lines) because "$3,884 a month" sits to its right. Same on dashboard row 1 (5 lines). Shared row layout.
- next-best-action/family: first view good (eyebrow, h1, one button) but the page is 3.9 screens / 735 words; "The order" lists 11 steps each with 2-3 paragraphs; item 8 is ~90 words. Title "Next best action" is consultant wording; empty state says "tax-sheltered accounts".
- shell gray row "Some of this uses our guesses: social security at full retirement age. >" shows ABOVE the h1 on pages that show no figure at all (next-best-action empty state, samMidSetup) and has lower-case "social security".
- alerts/new phone: "4 things to look at ... 4 to do" on a brand-new phone (four "Add ..." pages) instead of the one "Set up my plan" its siblings give; "The app needs your income", "every projection".
- alerts/family: pill wraps to its own line under long titles; "fix" pill is amber like "check" beside a red dot; what is the difference between "check" and "to do"?
- health-score/samMidSetup: "Needs work: 21 out of 100" for a plan whose spending is missing ("We can't tell yet whether your money lasts") -> a grade built on nothing; new phone correctly says "No score yet".
- health-score/family: "76 out of 100" in the ring and again in the h1 "Good: 76 out of 100"; "+13" badge reads as points earned, heading "Where the points are"; "+13" filled blue, "+5" outlined; looser line spacing than Needs attention rows; no button.
- monthly-review/family: h1 breaks "check-/in"; month chips under the filled button, the chosen one filled blue = second filled thing; step 2 sends you to find 'Save today's totals' "at the bottom of Net worth"; "File what came in" unclear; "optional" pills glued; "when its turn comes on Next best action".
- benchmarks: source lines on every card ("Federal Reserve, Survey of Consumer Finances 2025, in 2025 dollars (the median for all families is $215,900)"), "median", "families whose head is 35 to 44", "0.9x pay", "you 0.0x pay"; 356 words; empty state's filled button is the bare word "People"; page title "How am I doing" has no question mark, h1 does.
- timeline/family: 8.3 screens, 33 moments; "$20,000 due" for a goal; "when its turn comes on Next best action"; "The line turns green".
- pages: 17,602 px (21 screens), "158 pages across 18 topics." as the only intro, no h1.
- guesses/new: filled "Get started" + outlined "Back to the Dashboard" + shell "Set up my plan >" = three ways on for an empty page.
- dashboard/new phone: "Everything about your money in one place, on your own computer." read on a phone (Get started says "on your own devices"). Below the button, "What your plan will hold" is six numbered, tappable rows = a second way in that skips the questions. Counters: "Question 1 of 7" (setup), "Step 2 of 8" (path), "3 of 6 basics"/"all 6 steps done" (dashboard list).
- dashboard/samMidSetup: hero button "Continue your plan: Enter what goes out" AND a card "Fill in what you skipped ... Use these guesses / Not now" with a health-insurance question in it: two competing ways to give the same figure; page 2.6 screens. After "Use these guesses": green notice + Undo (good), Undo button touches the card below (0 px gap).
- shell gray row after guesses used: "Some of this uses our guesses: rent, or home costs besides the mortgage and insurance and health. >" (cannot be parsed).
- quick/family: first 1,000 px is "Your plan already answers" (5 rows, answer in big bold THEN the question in small bold; life-insurance row says the same sentence twice); the page's own form starts at y=1032. Chosen chip "30 years" is solid accent like the "See the answer" button (two filled blues on one screen): shared chip style.
- guesses/sam: rate box: "abc" -> "Type the rate as a number, like 6.5 for 6.5%." (good); "1350" -> the same error stays though 1350 is a number. Save turns filled while "Use the new guesses" is filled too (2 filled). After "That's about right" the card "Better guesses / Nothing left to change here." stays as an empty card. After "These look fine" the header still says "2 to look over". Row line "If it's off by about $200 a month, what's left each month could change by about $200." says nothing.
- guesses fold "Where our guesses come from / 70 tables from 18 publishers" opens to 16,864 px (20 screens, 2,800 words: "Table 1101. Quintiles of income before taxes: Annual expenditure means, shares, standard errors ...").
- next-best-action fold "Why this order": 'the r/personalfinance wiki's "prime directive" and the Bogleheads' "prioritizing investments"', "15.3% of 92.35% of self-employment profit".
- health-score fold "5 more parts": "13.5 out of 15", "1.3 out of 5", "8.6 out of 10" (decimals), top rows use "+13".
- dates: "since 1/1/2026", "The last saved point is from 1/1/2026", "You looked these over on 11/26/2026" vs "March 2039", "December 2026" elsewhere.
- plan/family at 320 px (shots/s-plan-300-320.png): "Your month" row = 12 lines in a ~100 px column, value wraps "$3,884 a / month".
- the path frame (cashflow/expenses?guide=plan&step=month): step named "Your month" on the Dashboard button and frame top, page title "Expenses", frame foot "Step 2 of 8 . See what's left each month"; links "Show me where" / "Done? Go to Next" sit 10 px off each other's baseline; frame takes the first ~500 px.
- setup: Q2 after "I work" is 1,823 px with 6 asks (who pays, pay, how often, plan at work, other money, what kind); Continue is below the first screen on 5 of 7 questions (y = 953, 1586, 951, 912, 904). Reveal for a person who skipped what they have: "You did it, Sam. Here is your money so far." over four tiles "Not yet" / "Depends on your spending" / "Not yet" / "Not worked out yet".
- quick/family answer: green notice "Saved. It lasted in 18 of 69 stretches." over the bad-news answer "In most stretches since 1928, $2,500 a month ran out before 30 years."
- pages search: "4 pages match "mortgage"" then 7 rows (Best match + the same pages again under their topics); placeholder cut at 390 px ("Search pages, e.g. mortgage, Roth, bu").
- monthly-review: finishing works with Undo ("October 2026 check-in finished. Undo"); good.
- dark mode: dashboard, timeline fine.


# FINAL (round 1) -- findings as returned, most valuable first

## p1-01 [sev 4, reach one, effort S] Your plan says "Nothing urgent. Keep going as you are." while three answers are "Not worked out yet"
- Routes: overview/plan
- Evidence: samMidSetup, overview/plan: rows "Your month: Not worked out yet: needs your spending.", "Emergency fund: Not worked out yet", "Your retirement: Not worked out yet", then the card "What to do next / Nothing urgent. Keep going as you are." (shots/plan-sam-760.png). The design log of 2026-11-06 says this card is held back until the gaps are filled.
- Fix: modules/overview/plan/view.js line 141: when any row on the page is "Not worked out yet", do not draw "Nothing urgent". Draw: heading "What to do next", the line "Three answers above are waiting for one figure: what you spend." and the outlined link "Enter what goes out ›" (same target as the page's filled button). Add the case to the module test.
- Files: modules/overview/plan/view.js, modules/overview/plan/compute.js

## p1-02 [sev 4, reach one, effort S] Plan health score grades a plan that has no spending: "Needs work: 21 out of 100"
- Routes: overview/health-score
- Evidence: samMidSetup, overview/health-score: ring "21 out of 100", h1 "Needs work: 21 out of 100"; first row "+25 Retirement on track: We can't tell yet whether your money lasts."; second "+15 Emergency fund: No bills you have to pay yet, so the emergency fund cannot be measured." A new phone correctly gets "No score yet".
- Fix: modules/overview/health-score/compute.js (scored, about line 240): keep scored false until spending is in the plan (pay alone is not enough), or while two or more of the seven parts cannot be measured. The page then reads h1 "No score yet", the line "Your score appears once the plan knows what you spend. One figure does it." and the filled button "Add what goes out ›". Never show "Needs work" beside a part that says "We can't tell yet".
- Files: modules/overview/health-score/compute.js, modules/overview/health-score/view.js

## p1-03 [sev 3, reach few, effort S] The two home pages squeeze a whole sentence into a narrow column beside the figure
- Routes: overview/dashboard, overview/plan
- Evidence: 390 px, family. Your plan, row "Your month": the 28-word sentence is 154 px wide and 146 px tall (8 lines) beside "$3,884 a month" (shots/family-plan-top.png); at 320 px it is 12 lines and the figure wraps "$3,884 a / month" (shots/s-plan-300-320.png). Dashboard "Left over each month": 218 px wide, 5 lines (shots/family-dashboard-top.png). At 320 px the Dashboard already does it right: title and figure on one line, the sentence full width under them (shots/s-dash-0-320.png).
- Fix: modules/overview/dashboard/view.js line 40 holds the stacked layout under @media (max-width: 359px): raise it to max-width: 519px so every phone gets title + figure on the first line and the sentence full width beneath. Give .pl-rows in modules/overview/plan/view.js the same rule (.pl-k display: contents; .pl-s order 5 and flex-basis 100%). Better still: one shared class in core/ui/base.css used by both pages, so the two home pages cannot drift.
- Files: modules/overview/dashboard/view.js, modules/overview/plan/view.js, core/ui/base.css

## p1-05 [sev 3, reach one, effort M] Mid-setup Dashboard asks for the same missing figure three ways and carries a question card
- Routes: overview/dashboard
- Evidence: samMidSetup, overview/dashboard, 2,174 px (2.6 screens): rows "Left over each month ... See below ›", "Emergency fund ... See below ›"; the filled button "Continue your plan: Enter what goes out ›" (wraps to two lines); then a card "Fill in what you skipped" with "Everyday spending about $2,910 a month", the question "How do you get health insurance?" (4 chips), "Use these guesses" and "Not now" (shots/samMidSetup-dashboard-top.png, shots/dash-sam-800.png). Three controls give the plan the same figure; nothing says which is the one to tap.
- Fix: modules/overview/dashboard/view.js: one decision, inside the hero. Headline "One figure is missing: what you spend." Line: "Typical for a household like yours: about $2,910 a month." Filled: "Type what I spend ›" (the path's step). Outlined beside it: "Use $2,910 for now". Drop the two "See below ›" links and the separate card; the health-insurance question lives on Our guesses and on the Expenses step. Keep the green "Saved: about $3,000 a month of spending is counted now ... Undo" exactly as it is. The first view comes back to about one screen.
- Files: modules/overview/dashboard/view.js, modules/overview/guesses/view.js

## p1-04 [sev 3, reach few, effort M] One plan, three counters, and a second way in under the first button
- Routes: overview/dashboard, overview/start
- Evidence: New phone, Dashboard: filled "Set up my plan ›", then the card "What your plan will hold" = six numbered rows with chevrons ("1 Add your accounts and balances ›" ... "6 Look over our guesses ›") that open the raw pages and skip the questions (shots/new-dashboard-top.png). samMidSetup: Dashboard says "What's in your plan: 3 of 6 basics", Get started says "Step 1 of 5", the questions say "Question 1 of 7". Family Dashboard: "Your plan: step 2 of 8" over the button and, at the foot, "Set up your plan: all 6 steps done ✓" (shots/dash-family-640.png).
- Fix: modules/overview/dashboard/view.js: retire the six-row list in the household's view (the log of 2026-11-06 already says no second walk). New phone: in its place the three untappable promises the setup welcome uses ("See what you own and owe", "Know what's left each month", "Get your first three moves"). Under way: nothing, or the path's own track with its step names. Complete: drop the "all 6 steps done ✓" row. Two counters remain: "Question N of 7" inside the questions, "Step N of M" everywhere else.
- Files: modules/overview/dashboard/view.js, modules/overview/dashboard/compute.js

## p1-08 [sev 3, reach app, effort S] A chosen chip is drawn exactly like the filled button
- Routes: overview/monthly-review, overview/quick, overview/timeline
- Evidence: Monthly check-in: the filled "Next: Save the month's net worth ›" and, right under it, the chosen chip "October 2026": both solid rgb(37, 99, 235) with white text (shots/family-monthly-review-top.png). Quick answers: chip "30 years" beside the button "See the answer" (shots/quick-family-1000.png). Life timeline: "Everything 33". core/ui/base.css line 344: .chip.on { background: var(--accent); ... }. The setup questions already draw a chosen chip as a light tint with an accent border ("An employer", shots/setupwalk-q2-work.png).
- Fix: core/ui/base.css .chip.on: background var(--accent-soft), border-color var(--accent), color var(--accent-ink), font-weight 600: the look the setup questions use. One rule; every page then shows one solid blue thing per screen, which is what the one-filled-button rule is for.
- Files: core/ui/base.css

## p1-10 [sev 3, reach one, effort M] Redesign Plan health score: the number is said twice, "+13" reads as points earned, there is no action
- Routes: overview/health-score
- Evidence: family: ring "76 out of 100" and directly under it h1 "Good: 76 out of 100" (the first 520 px say one thing twice); heading "Where the points are"; badges "+13" (solid blue) and "+5" (outlined) with no word saying they are points still to gain; the folded rows use another form with decimals ("13.5 out of 15", "1.3 out of 5", "8.6 out of 10"); row text runs about 22 px a line against 17.5 px for the same sentence on Needs attention; the page has no button (shots/family-health-score-top.png).
- Fix: modules/overview/health-score/view.js. First view in these words: the ring "76" beside h1 "Good. 24 points to gain."; one sentence "Most of them are in your emergency fund (13) and in protecting your family (5)."; filled "Add to your emergency fund ›" (the top row's page). Card heading "Where you can gain points"; each row: title, "13 to gain" at the right, one line under. The part "5 more parts" uses the same form in whole numbers ("Saving each month: all 15", "Goals: 1 of 5"). Use the .page-list row that Needs attention uses so the two siblings match.
- Files: modules/overview/health-score/view.js, modules/overview/health-score/compute.js

## p1-09 [sev 3, reach one, effort M] Redesign Next best action: a clear first card, then three screens of wall under a consultant's title
- Routes: overview/next-best-action
- Evidence: family: 3,273 px (3.9 screens), 735 words (an answer page's budget is 160). After the good hero ("Next, for your spare money / A starter emergency fund / ... / Open Emergency fund ›") come "Each month's money" (7 rows) and "The order": 11 steps, each a title, a sentence, a bold blue line that looks like a link and is not one ("Done by about January 2027 at $3,884 a month.") and a gray reason; step 8 runs to about 90 words (shots/nba-1500.png). Empty page: "then the tax-sheltered accounts". The row "Why this order" opens on: the r/personalfinance wiki's "prime directive" and the Bogleheads' "prioritizing investments", and "15.3% of 92.35% of self-employment profit".
- Fix: modules/overview/next-best-action. Title, menu name and empty h1: "What to do with spare money". First view: the hero as it is; then one card "The order" with three rows only: "✓ Spend less than you bring in", "Now: A starter emergency fund: $568 to go, done by about December 2026", "Then: Protect the people who count on you"; then the quiet row "8 more steps" (rest() in core/ui/more.js). A row is a title and one line; its reason shows on the page it opens. The date line in dark text, weight 600, not accent blue. "Each month's money" becomes the part "How this is worked out". Empty page: "...then the retirement accounts that save tax." Why this order: "It follows the order most planners and the well-known personal-finance guides agree on."
- Files: modules/overview/next-best-action/view.js, modules/overview/next-best-action/module.js, modules/overview/next-best-action/compute.js

## p1-11 [sev 3, reach one, effort M] Redesign All pages: 21 screens of flat list, and search draws its results twice
- Routes: overview/pages
- Evidence: family: 17,602 px tall, 4,152 words; the only intro is "158 pages across 18 topics." and there is no h1 (shots/family-pages-top.png). Search "mortgage": "4 pages match" but 7 rows are drawn: "Best match" (Mortgage, Debts, What lenders see) and then the same pages again under Overview / Assets and debts / Debt. The placeholder is cut at 390 px: "Search pages, e.g. mortgage, Roth, bu".
- Fix: modules/overview/pages/view.js. Before a search: h1 "Find a page", the box (placeholder "Search, like mortgage"), then the 18 topics as 18 shut rows ("🏠 Overview · 14 pages ›") that open in place to their pages (title and one line each): a screen and a half instead of 21. During a search: only the ranked list, each page once, its topic as a small label; the count line counts what is drawn. Keep the good miss line ("No page matches ... Try another word, like mortgage, Roth or budget.").
- Files: modules/overview/pages/view.js

## p1-12 [sev 3, reach one, effort M] Monthly check-in sends you to another page to find a button
- Routes: overview/monthly-review, overview/alerts
- Evidence: family, step 2: "Save the month's net worth. Today's totals: $287,100. Save them with "Save today's totals", at the bottom of Net worth, to build the history." The filled "Next: Save the month's net worth ›" opens Net worth, where the person must scroll to the foot and find that button. Needs attention's row "Housekeeping · 1 small job" asks for the same thing a third way.
- Fix: modules/overview/monthly-review/view.js: the step is done in place. Row text "Today's totals: $287,100."; the hero's filled button reads "Save today's totals" and writes the snapshot through ctx.store.update; then the green line "Saved: $287,100 on November 26. Undo" and the step ticks. Net worth keeps its own button for people who start there.
- Files: modules/overview/monthly-review/view.js, modules/overview/monthly-review/compute.js

## p1-06 [sev 3, reach few, effort S] "$3,884 left over" beside "About $58,000 a year builds up" cannot be added up by a reader
- Routes: overview/dashboard, overview/plan
- Evidence: Dashboard and Your plan, family: "Left over each month $3,884. After tax, bills and saving. About $58,000 a year builds up in checking, savings and your goals, and $15,800 more goes into retirement." 3,884 x 12 = 46,608, not 58,000 (the other $11,400 is the $950 a month of goal saving, shown only on Next best action). 28 words: the longest line on both home pages.
- Fix: On the two home pages say only "After tax, bills and saving." The longer account goes on the page the row opens, as a sum a person can follow: "$3,884 left over + $950 you already save for goals = about $58,000 a year building up outside retirement. Another $15,800 a year goes into retirement."
- Files: modules/overview/dashboard/compute.js, modules/overview/plan/compute.js

## p1-18 [sev 3, reach many, effort S] The gray "Some of this uses our guesses" line shows where nothing is shown, and cannot be read
- Routes: overview/next-best-action, overview/benchmarks, overview/health-score, overview/timeline, overview/dashboard
- Evidence: samMidSetup, Next best action: the line "Some of this uses our guesses: social security at full retirement age. ›" stands above the h1 of a page that shows no figure at all (it only lists what is missing); the same on How am I doing, Plan health score and Life timeline. After "Use these guesses" the Dashboard's line reads "Some of this uses our guesses: rent, or home costs besides the mortgage and insurance and health. ›". "social security" is lower-case here and capitalised everywhere else.
- Fix: core/ui/dom.js guessNoteWords (line 167) and the shell that draws it: (1) no line when the page drew its empty or 'it needs' state; (2) short fixed names joined with commas and one "and", proper names kept capitalised: "Some of this uses our guesses: rent and health insurance, and 7 more. ›"; (3) draw it under the page's hero, not above the h1.
- Files: core/ui/dom.js, core/app.js

## p1-14 [sev 3, reach one, effort S] Quick answers opens with 1,000 px of plan recap, and each row puts the answer above its question
- Routes: overview/quick
- Evidence: family: the section "Your plan already answers" holds 5 rows and ends at y=1,032, where the page's own tool ("Will my savings last?") begins. A row reads: "The money lasts" (largest type), "Will my money last?" (small bold), then 3 to 6 lines. The life-insurance row says its sentence twice: the title "No life insurance on Ana: Bo and Cy would be about $312,000 short" (3 lines) and under it "If Ana died this year, Bo and Cy would be about $312,000 short. ..." (shots/quick-family-0.png).
- Fix: modules/overview/quick/view.js: a row is the question as its title ("Will my money last?") and the answer as one bold line under it ("The money lasts"); the detail is on the page it opens. Show three rows and the quiet row "2 more answers" (rest()). The tool and "Other quick questions" then begin on the first screen.
- Files: modules/overview/quick/view.js

## p1-15 [sev 3, reach one, effort S] Quick answer: a green "Saved." over bad news, and "stretches"
- Routes: overview/quick
- Evidence: $400,000 saved, $2,500 a month, 30 years: green notice "Saved. It lasted in 18 of 69 stretches." then "In most stretches since 1928, $2,500 a month ran out before 30 years." (shots/quick-answer.png). Green means good in this app; here the money ran out 51 times in 69. Nothing was added to the plan, yet it says Saved. Empty submit: "2 boxes need a fix: Saved for retirement; To take out each month." for two boxes that are only empty.
- Fix: modules/overview/quick/view.js and compute.js. Headline: "Probably not. $2,500 a month ran out before 30 years in 51 of the 69 thirty-year periods since 1928." Notice: plain style, "Worked out from your numbers."; green only when the answer is good. Empty submit: "Fill in 2 boxes: Saved for retirement; To take out each month."
- Files: modules/overview/quick/view.js, modules/overview/quick/compute.js

## p1-16 [sev 3, reach one, effort S] Our guesses: a rate of 1350 is answered with "Type the rate as a number"
- Routes: overview/guesses
- Evidence: sam, overview/guesses, "Car loan: interest rate": typed 1350, tapped Save: the red line stays "Type the rate as a number, like 6.5 for 6.5%." and nothing is saved (shots/guess-save-ok.png). 1350 is a number; the person is told the wrong thing. While the box holds typing, Save turns solid blue beside the already solid "Use the new guesses": two filled buttons on one screen.
- Fix: modules/overview/guesses/view.js about line 490: when the value is a number but out of range, say the range: "That looks too high for an interest rate. Type a rate between 0 and 60, like 6.5." (for money: "That looks too large. Check the number of zeros."). Keep Save outlined while "Use the new guesses" is on the page.
- Files: modules/overview/guesses/view.js

## p1-21 [sev 3, reach one, effort S] A phone is told its plan is "on your own computer"
- Routes: overview/dashboard
- Evidence: New phone, overview/dashboard: "Everything about your money in one place, on your own computer. Nothing here goes to the cloud." (shots/new-dashboard-top.png). The owner reads the app on a phone with no computer attached; Get started on the same phone says "Everything stays on your own devices."
- Fix: modules/overview/dashboard/view.js line 95: "Everything about your money in one place. It stays on this device; nothing goes to the cloud." (or reuse Get started's sentence so the two first screens agree).
- Files: modules/overview/dashboard/view.js

## p1-20 [sev 3, reach one, effort M] "Question 2 of 7" is six questions, and Continue is below the screen on five of the seven
- Routes: overview/setup
- Evidence: New phone, Question 2 "What comes in?" after tapping "I work": 1,823 px holding Who pays you (2 chips), Pay before tax, "I only know what reaches my bank", How often (5 chips), "Retirement plan at work?" (3 chips), "Any other money coming in each month?" and "What kind" (4 chips); Continue at y=1,586 (shots/setupwalk-q2-work.png). The welcome promised "A few easy questions, one at a time". Continue's y on the seven screens: 953, 1,586, 951, 656, 750, 912, 904 (the first screen ends at 844). Question 1 holds four asks (name, who, children, state).
- Fix: modules/overview/setup/view.js, money screen: keep pay and How often in view; put the rest behind quiet rows in plain words, shut until tapped: "I work for myself" (a link under the pay box, in place of the Who pays you chips), "Any other money coming in?" (opens its box and chips); move "Retirement plan at work?" to Question 4 ("What do you have?"), where the Retirement tile already is. Question 1: the state picker becomes one row "Where you live (for state tax)". Aim: Continue above 844 px on every screen before anything is opened.
- Files: modules/overview/setup/view.js

## p1-19 [sev 3, reach one, effort M] How am I doing: survey words and a source line on every card
- Routes: overview/benchmarks
- Evidence: family, 1,835 px, 356 words: "Against families whose head is 35 to 44 (the Federal Reserve's 2025 survey)"; "median $155,600"; "you 0.9x pay", "aim 2.2x pay"; under every card a source line in view ("Federal Reserve, Survey of Consumer Finances 2025, in 2025 dollars (the median for all families is $215,900)", "Fidelity's savings guideline: 1x pay by 30, 3x by 40 ...") (shots/family-benchmarks-top.png). samMidSetup: "you 0.0x pay", "$0 a year goes into retirement accounts ... 0% of pay". New phone: the one filled button is the bare word "People". The page title "How am I doing" has no question mark; the h1 on the empty page has one.
- Fix: modules/overview/benchmarks/view.js. Under the h1 "Ahead on 3 of 6": "Compared with households your age and the usual rules of thumb. A compass, not a grade." Cards: "typical household your age: $155,600" for median; "you: 0.9 years of pay saved · guideline: 2.2 years"; a zero in words ("nothing saved for retirement yet"). All source lines move into one part at the foot titled "Where these numbers come from". Empty page button: "Add your birth date ›". Title: "How am I doing?".
- Files: modules/overview/benchmarks/view.js, modules/overview/benchmarks/compute.js, modules/overview/benchmarks/module.js

## p1-17 [sev 3, reach one, effort M] "Where our guesses come from" opens into 20 screens
- Routes: overview/guesses
- Evidence: family, overview/guesses: the quiet row "Where our guesses come from · 70 tables from 18 publishers" opens in place to 16,864 px and about 2,800 words ("Table 1101. Quintiles of income before taxes: Annual expenditure means, shares, standard errors, and relative standard errors ..."). docs/OPTIONAL.md R15 allows an open part 1,300 px. The way on at the foot is pushed 20 screens down.
- Fix: modules/overview/guesses/view.js: inside the part list only the 18 publishers, one row each ("U.S. Bureau of Labor Statistics · 9 tables ›"), each opening its tables (R11 allows a list whose rows open); or make it a "More on this" row to its own report page. Give each table a plain name first ("What households spend, by income") with the official title in small type.
- Files: modules/overview/guesses/view.js

## p1-07 [sev 3, reach one, effort S, OWNER DECISION] Owner's call: the Dashboard's one filled button continues the tour while the red item waits
- Routes: overview/dashboard
- Evidence: family, overview/dashboard: headline "Your month works. Your emergency fund is thin.", red dot "Emergency fund 0.9 months, Aim for 6", and the one filled button is "Continue your plan: Your month ›" (step 2 of 8), although Your plan says "Everything below is worked out already; the next steps go through it with you." The fix for the red item ("$568 more in usable cash reaches one month") is on Next best action, reached through "See your plan so far" or the menu.
- Fix: The decision of 2026-11-06 makes this button follow the path while it is under way. For a plan whose every answer is already worked out I would let the first move win: filled "Add $568 to your emergency fund ›" and, under it, outlined "Continue the tour: step 2 of 8 ›". This changes a logged decision, so it is the owner's to allow.
- Files: modules/overview/dashboard/view.js

## p1-23 [sev 2, reach many, effort S] One step of the path has three names, and the frame's two links sit crooked
- Routes: overview/guide, overview/dashboard
- Evidence: Dashboard button "Continue your plan: Your month ›"; the page it opens is titled "Expenses"; frame top "Your plan · Step 2 of 8 / Your month. Read what is left each month at the top."; frame foot "Step 2 of 8 · See what's left each month" (shots/path-step-top.png, shots/path-step-bottom.png). In the top card "Show me where" sits about 10 px lower than "Done? Go to Next ↓" and has a different left padding.
- Fix: modules/overview/guide/frame.js: one name for a step in both places ("Step 2 of 8 · Your month"), and show it as the top bar title while the step bar is on ("Your month", not "Expenses"). Put the two links in one flex row, align-items: baseline, the same padding.
- Files: modules/overview/guide/frame.js, modules/overview/guide/compute.js

## p1-28 [sev 2, reach many, effort S] Empty pages show "Set up my plan ›" twice, or two different starts
- Routes: overview/monthly-review, overview/next-best-action, overview/health-score, overview/benchmarks, overview/timeline, overview/guesses
- Evidence: New phone: Monthly check-in ends "Set up my plan ›" (the page's filled button) and again "Set up my plan ›" (the shell's row); the same on Next best action and Plan health score. How am I doing: its own button "People" plus the shell's "Set up my plan ›". Life timeline: "Add the people in your household" plus the shell's. Our guesses: filled "Get started", outlined "Back to the Dashboard" and the shell's row.
- Fix: The shell's way-on row (words from modules/overview/guide/compute.js line 278, drawn by core/app.js): do not draw it when the page's own filled button has the same address. On these empty states every Overview page uses one filled button, "Set up my plan ›", so a new person meets the same start everywhere.
- Files: core/app.js, modules/overview/guide/compute.js, modules/overview/benchmarks/view.js, modules/overview/timeline/view.js, modules/overview/guesses/view.js

## p1-26 [sev 2, reach many, effort S] Dates are written two ways
- Routes: overview/dashboard, overview/alerts, overview/guesses
- Evidence: Dashboard tile "+$30,100 since 1/1/2026"; Needs attention "The last saved point is from 1/1/2026"; Our guesses "You looked these over on 11/26/2026"; the Expenses step "ended 8/31/2026". The same app writes "March 2039", "December 2026", "June 30" and "Checked in on November 26, 2026" elsewhere.
- Fix: core/format.js date(): return the month in words ("Jan 1, 2026"; "January 1" when it is this year) wherever a date is shown to a person; keep the numeric form for downloaded files only. One function, every page.
- Files: core/format.js

## p1-22 [sev 2, reach one, effort S] Needs attention on a new phone lists four chores instead of the one start
- Routes: overview/alerts
- Evidence: New phone, overview/alerts: "4 things to look at / 4 to do. Worst first": "Add the people in your household", "Add your accounts", "Enter what comes in", "Enter what goes out", each opening a raw page; "The app needs your income ..."; "every projection start from your balances". Its siblings (Plan health score, Monthly check-in, Your plan) say one sentence and "Set up my plan ›".
- Fix: modules/overview/alerts/view.js: with no plan, the sibling empty state: h1 "Nothing to look at yet", "Once your plan is set up, anything that needs you shows up here, worst first.", filled "Set up my plan ›". Mid-setup keeps its single item. "The app needs" becomes "Your plan needs"; "projection" becomes "forecast".
- Files: modules/overview/alerts/view.js, modules/overview/alerts/compute.js

## p1-13 [sev 2, reach one, effort S] Monthly check-in: "File what came in", an h1 broken at "check-", month chips with no label
- Routes: overview/monthly-review
- Evidence: 390 px: h1 "The October 2026 check-in" breaks as "check-" / "in" (shots/family-monthly-review-top.png). Step 4 "File what came in" (it means sorting the bank lines; it reads like income). Step 6 "Japan trip starts in December 2026, when its turn comes on Next best action." The chips "November 2026 / October 2026" sit under the button with no label, newest first. "Bring in the bank files" for importing a file.
- Fix: modules/overview/monthly-review/view.js: h1 "Your October check-in" (the year only when it is not this year; keep "check-in" on one line with white-space: nowrap). Steps: "Add this month's bank file (optional)", "Sort the new transactions (optional)", "Compare spending with your budget (optional)": the word in the line, no pill. Month chips under the label "Which month", older month first, below the hero.
- Files: modules/overview/monthly-review/view.js, modules/overview/monthly-review/compute.js

## p1-24 [sev 2, reach few, effort S] Four step lists, four looks for "done"
- Routes: overview/guide, overview/monthly-review, overview/next-best-action, overview/dashboard
- Evidence: A guide's page: done steps are gray and struck through ("Add each loan and card", shots/guide-detail.png; core/ui/base.css line 311). Monthly check-in: a done step in normal bold with a green tick. Next best action: a done step gray, not struck. Dashboard checklist: tick, normal text. A struck-through line also reads as removed, not done.
- Fix: core/ui/base.css .steps li.done .lbl: drop text-decoration: line-through; keep the green tick and the muted colour, with the small word "Done" under the title. Draw all four lists with ui.steps so one rule covers them.
- Files: core/ui/base.css, modules/overview/guide/view.js, modules/overview/next-best-action/view.js, modules/overview/monthly-review/view.js

## p1-25 [sev 2, reach few, effort S] Status pills drop to their own line, and three kinds are never explained
- Routes: overview/alerts, overview/monthly-review
- Evidence: Needs attention: "About $5,253 of tax to pay in April" then the pill "check" alone on the next line, indented further than the title; the same under "No life insurance on Ana ..." (shots/family-alerts-top.png). Monthly check-in: "Spending against the budget" / "optional" (shots/monthly-bottom.png). The "fix" pill is amber like "check" though its dot is red. Hero: "1 to fix, 3 to check, 2 to do": the difference between check and to do is not said.
- Fix: modules/overview/alerts/view.js and the shared .page-list row in core/ui/base.css: the pill sits on the row's first line at the right edge (title min-width 0, pill flex: none), or under the title flush left. The "fix" pill takes the red tokens. Say the three kinds once in the hero: "1 to fix now, 3 to check, 2 for when you have time."
- Files: modules/overview/alerts/view.js, core/ui/base.css

## p1-27 [sev 2, reach one, effort S] Our guesses: what is left on screen after you answer
- Routes: overview/guesses
- Evidence: sam: after "These look fine" the green line says "Thanks. Our guesses stay as they are until you type the real figures." and the hero still says "2 to look over". After "That's about right" on the car loan, the card "Better guesses / Nothing left to change here." stays as an empty card. A row's line: "If it's off by about $200 a month, what's left each month could change by about $200."
- Fix: modules/overview/guesses/view.js: after "These look fine" the hero line reads "Looked over on Nov 26. 2 figures are still our guesses." Remove the "Better guesses" card when nothing is left in it. Show the "If it's off by ..." line only when the effect is not the same amount as the error.
- Files: modules/overview/guesses/view.js

## p1-29 [sev 2, reach few, effort S] Goals are "due" and wait for "their turn on Next best action"
- Routes: overview/timeline, overview/monthly-review, overview/health-score
- Evidence: Life timeline: "Emergency fund / $20,000 due. Behind: about $1,200 a month is needed."; "Japan trip / $8,000 due. Saving for it starts in December 2026, when its turn comes on Next best action." (shots/d-time-900-dark.png). The second sentence is also on Monthly check-in step 6 and in the health score's Goals part. "Due" is a bill's word; "its turn on Next best action" names a page, not a reason.
- Fix: The shared goal sentence (timeline, monthly-review and health-score computes): "$20,000 by June 30. Behind: needs about $1,200 a month." and "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it."
- Files: modules/overview/timeline/compute.js, modules/overview/monthly-review/compute.js, modules/overview/health-score/compute.js

## p1-30 [sev 2, reach one, effort S] Your plan: "All 1 of our guesses", a Goals heading with no goals, a row that says "Worth a look"
- Routes: overview/plan
- Evidence: samMidSetup, overview/plan: link "All 1 of our guesses ›"; card heading "Goals and this year's tax" holding only "This year's tax"; the quiet row "What we're counting on · Worth a look" (inside: four assumptions and a "These sound fine" button) (shots/plan-sam-760.png). Family: the page is 2,780 px (3.3 screens); each "What to do next" row carries up to 40 words.
- Fix: modules/overview/plan/view.js line 149: "See our 1 guess ›" / "See all 9 of our guesses ›". The heading follows what is inside ("This year's tax" alone when there is no goal). Row status: "4 figures · not checked yet", then "checked Nov 26". "What to do next" rows keep their title and first sentence.
- Files: modules/overview/plan/view.js

## p1-32 [sev 2, reach one, effort S] The setup's last screen cheers over four tiles that say "not yet" three ways
- Routes: overview/setup
- Evidence: New phone, pay typed, nothing ticked under "What do you have?": "✓ You did it, Sam. Here is your money so far." then tiles "Not yet / What you own, minus what you owe", "Depends on your spending / Left over each month", "Not yet / Emergency fund / Needs your savings. Add them ›", "Not worked out yet / Retirement / Needs your savings. Add it ›" (shots/setupwalk-final.png). "What do you have?" let Continue pass with nothing ticked and no word; Question 2 asks first.
- Fix: modules/overview/setup/view.js, last screen: with fewer than two figures, the title "You're set up, Sam. Two more answers fill this in." One form for an empty tile: "Not yet", what it needs, "Add it ›". On "What do you have?" ask once, as Question 2 does: "Nothing ticked. Tap what you have, or tap Continue again if you have none of these."
- Files: modules/overview/setup/view.js

## p1-31 [sev 2, reach one, effort S] Get started says "build your plan" three times and offers two look-alike exits
- Routes: overview/start
- Evidence: New phone, overview/start: top bar "Get started", h1 "Let's build your plan", eyebrow "Start here", card title "Build my plan"; under the card "Just exploring? Go to the dashboard ›" and "Just looking? See a pretend family's plan ›" (shots/walk-00-first-open.png).
- Fix: modules/overview/start/view.js: drop the card's title (the h1, the sentence, the three ticks and "Let's go" are enough). One exit: "Not ready? See a pretend family's plan ›"; drop the dashboard link (the menu has it, and an empty dashboard only repeats "Set up my plan").
- Files: modules/overview/start/view.js

## p1-34 [sev 2, reach one, effort S] Dashboard tiles: zeros for a near-empty plan, five lines of small print for a full one
- Routes: overview/dashboard
- Evidence: samMidSetup: "$0 / You owe / nothing on file", "0 / Goals / none set yet" (shots/dash-sam-800.png). Family: "4 / Goals / 3 goals behind (they need about $1,664 more a month); 1 starts in December 2026": five small lines, twice its neighbour's (shots/dash-family-640.png).
- Fix: modules/overview/dashboard/view.js tiles: an empty figure is a word ("Nothing / You owe"; "None yet / Goals · Set one ›"). The Goals tile's small line is "3 behind"; the rest is on Goals. Every tile keeps to one or two small lines.
- Files: modules/overview/dashboard/view.js, modules/overview/dashboard/compute.js

## p1-33 [sev 1, reach few, effort S] Buttons that touch their neighbours, and primary buttons of two widths
- Routes: overview/dashboard, overview/monthly-review, overview/next-best-action, overview/quick
- Evidence: Dashboard after "Use these guesses": the "Undo" button sits flush on the next card (0 px) (shots/sam-dash-after-use.png). Monthly check-in: "Finish the October 2026 check-in" touches the note box (shots/monthly-bottom.png). Next best action's "Open Emergency fund ›" and Quick answers' "See the answer" are as wide as their words; Dashboard's and Your plan's filled buttons are full width.
- Fix: core/ui/base.css: Undo goes inside the green box at its right ("Saved ... Undo") or the notice-with-Undo wrapper gets margin-bottom: var(--gap); a button row after a textarea gets 12 px above. One width for a page's filled button under 520 px: full width.
- Files: core/ui/base.css, core/ui/undo.js

## p1-35 [sev 2, reach app, effort S, OWNER DECISION] Owner's call: the home page is called "Dashboard"
- Routes: overview/dashboard
- Evidence: Top bar "Dashboard"; links "Just exploring? Go to the dashboard ›", "Go to my dashboard ›", "Back to the Dashboard"; Your plan: "the Dashboard says when". The app's own rule is words a layperson would say; a person calls this page home. Four pages (Dashboard, Your plan, Get started, Step by step) lead with the same "Continue your plan" button, so the name is all that tells them apart.
- Fix: Rename the page "Home" (the module's title and the links quoted above). The owner uses the word dashboard himself, so it is his to decide.
- Files: modules/overview/dashboard/module.js, modules/overview/start/view.js, modules/overview/guesses/view.js, modules/overview/plan/view.js

# Page scores
- overview/dashboard: 3 -- With a full plan the headline, three coloured rows and one button are right, but a new or half-set-up phone gets three counters, a second way in, a squeezed sentence and 2.6 screens with a question card.
- overview/start: 4 -- First open is calm and has one obvious button; only the triple heading and two look-alike exits get in the way.
- overview/setup: 4 -- The questions are friendly and their asks appear right above Continue, but Question 2 is six questions and Continue is under the screen on five of seven.
- overview/plan: 3 -- The "In short" sentence is the best line in the app, but the rows squeeze into 8 to 12 lines, the page runs 3.3 screens and it says "Nothing urgent" over unanswered rows.
- overview/guide: 4 -- A plain list of guides with times and how much is already done; struck-through done steps and no primary action keep it from a 5.
- overview/quick: 3 -- The tool works and folds its inputs well, but 1,000 px of plan recap come first and the answer line talks of "stretches" under a green "Saved".
- overview/next-best-action: 2 -- A strong first card under a consultant's title, followed by three screens of eleven dense steps with blue lines that look like links.
- overview/alerts: 4 -- Worst first, one link each, calm; pills wrap and the new-phone state lists four chores instead of one start.
- overview/health-score: 2 -- Says the number twice, shows "+13" without saying it is still to gain, has no action, and grades a plan with no spending as "Needs work: 21".
- overview/monthly-review: 3 -- A clear checklist that finishes with Undo, but its first job sends you to find a button on another page and several steps are in filing-clerk words.
- overview/timeline: 4 -- The year-by-year list with ages, coloured edges and "5 quiet years" is a pleasure to scroll; it is long and calls goals "due".
- overview/benchmarks: 3 -- The bars read at a glance, but "median", "families whose head is", "0.9x pay" and a source line on every card make it sound like a survey report.
- overview/guesses: 3 -- The idea and the rows are good and every answer confirms itself, but an out-of-range figure gets the wrong error, answered cards linger and one row opens into 20 screens.
- overview/pages: 2 -- 158 pages in one flat list 21 screens long, with search results drawn twice and a cut-off placeholder.

# Ideas
- One Home instead of four front doors: Dashboard, Your plan, Get started (once a plan exists) and Step by step all lead with the same "Continue your plan" button; a layperson cannot say which one is home, and each page re-tells the same three answers in its own row style. How: Home = the headline sentence, three status rows, one button; "Your whole plan" is its second screen (the same page, further down), Get started shows only on a phone with no plan, and Step by step becomes "All steps" reached from the step bar.
- A three-line answer hero shared by every Overview answer page: Needs attention, Health score, How am I doing, Next best action and Life timeline each built their own hero and their own row; they differ in line spacing, button width, pill place and whether there is an action at all. How: One helper in core/ui (verdict words, one sentence, one filled action, optional ring or bar) and one row class; the five pages pass data only, so the siblings cannot drift again.
- Now, next, later: every long list opens as three rows: The order (11 steps), the timeline (33 moments), All pages (158), the check-in (8 steps) all open in full; the person wants what is now and what is next. How: rest() from core/ui/more.js with a 'now / next / N more' cut, used the same way on all four; the full list stays one quiet tap away.
- "Since you were last here" on Home: A returning person has no reason to look past the first line; the app already saves monthly totals and check-ins but never says what moved. How: One quiet line under the headline built from the last saved totals: "Since October: you own $4,200 more, the emergency fund went from 0.9 to 1.1 months." Nothing when nothing was saved.

# Keep
- The setup's ask right above Continue ("Tap the one that fits: I work, I'm retired or Not working now. Or tap Continue again to leave it for later." with "Show me ↑"), and its gray guess boxes with the reason under them ("Our guess: typical full-time pay in Texas.").
- The Dashboard's headline sentence with three coloured status rows ("Your month works. Your emergency fund is thin.") and Your plan's "In short:" sentence: answers a person can repeat.
- Confirmation where the eye is, with Undo: "Saved: about $3,000 a month of spending is counted now ... Undo", "October 2026 check-in finished. Undo", and the small echo by the button on Our guesses.
- The pretend family's banner on every page: "A pretend family. Nothing here touches your plan. Changes here are forgotten when you leave." with "Leave ›".
- Life timeline's year-by-year list (year, everyone's age, cards with a coloured edge, "5 quiet years") and the path frame's foot ("✓ Done.", one filled "Next: Your debts ›", "‹ Back", "All steps ›").

# Coverage
All 14 Overview pages opened on a 390 x 844 touch phone in the sandbox with three households each: family (full plan), a brand-new phone (plan: null) and samMidSetup (pay and $2,000 only); sam (finished setup) for Our guesses. Text of every page x household is in $SP/uxr/r1/p1/dumps/, screenshots in $SP/uxr/r1/p1/shots/, running notes in $SP/uxr/r1/p1/findings.md. census() ran on every page and household: no control under 44 px, no unnamed control, nothing off the right edge (scrollWidth = 390 on all, 320 on the five pages checked at 320 px), no NaN / undefined / null on screen, no page errors. Tasks done once: first open to Question 1; all seven setup questions to the last screen; Continue with nothing chosen; 'Use these guesses' with Undo and a reload; save a wrong and a right figure on Our guesses, 'That's about right', 'These look fine'; the quick answer form empty and filled; finish a monthly check-in with Undo; the timeline filter; All pages search (hit, miss, plain-words query); the pretend family and its Leave banner; one guide; one step of the path top and foot; every quiet row on the family's pages opened once. Dark mode shot on 5 pages (Dashboard, Step by step, How am I doing, Life timeline, Plan health score; two read as images, all five measured). 320 px on 5 pages (Dashboard, Your plan, Monthly check-in read; Needs attention, How am I doing measured). About 45 images read. Not covered: desktop and landscape, the menu drawer, couples in the setup questions, the setup's amount screens for what you have and owe (none were ticked), larger text sizes, pages that need the AI helper or the computer (none of the 14 does; all show on a phone). One thing that looked like a bug and is not: core/taps.js swallows a second tap 120 to 800 ms after one that changed the page, so a script must pause about a second between taps.
