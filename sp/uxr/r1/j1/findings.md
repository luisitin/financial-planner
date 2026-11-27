# j1 findings (Riley's first-open walk), final list in the order returned

value = severity x reach (app 4, many 3, few 2, one 1) / effort (S 1, M 2, L 3)

## j1-search-rank  (sev 3, reach app, effort S, value 12.0)
**Search puts seven topic-name hits above the page that is named for the word**

Evidence: Menu search "debt": 23 results; "Pay off debts" is 9th, under Debts, Net worth, Update my balances, Account detail, Emergency fund, Asset register, Net worth projection, Balance sheet (every page of the topic "Assets and debts"). "spend": Expenses is 5th, after How much to take out, Will the money last?, Withdrawal order, Roth conversions. "am i ok": only "browse All pages". Results read from the open menu ($SP/uxr/r1/j1/shots/48-search-debt.png).

Fix: core/app.js buildNav (lines 147-155): while a word is typed, first draw a flat list "Best matches" of up to 5 pages whose own title holds the word (matchScore 0) from every topic, the path's pages first (Your plan, Dashboard, the step pages), then the topics as today. In core/search.js add the owner-style phrases "am i ok", "how am i doing", "okay" -> Dashboard, Your plan; and make "spend", "spending" prefer Expenses, Budget, Where the money goes over the retirement pages.

Files: core/app.js, core/search.js

## j1-continue-below-fold  (sev 3, reach few, effort S, value 6.0)
**Continue is under the first screen on 8 of the 10 question screens**

Evidence: At 390 x 844 the top edge of Continue is at y=953 (Who is this plan for?), 923 and 1,586 once "I work" is tapped (What comes in?), 951 (Your age), 915 (About how much is in each?), 814 with its bottom cut at 866 (Do you owe money?), 983 (Tell us about each one), 1,060 or 2,122 with the split open (What do you spend?), 904 (What are you working toward?). Only "What do you have?" (656) and "How much, and by when?" (690) show it. The first control starts at y=319 to 347: top bar 56, back/progress row 44, the "Question n of 7" line 30, the emoji 52, heading and help. 8 of Riley's 11 scrolls-to-find-the-button were here. $SP/uxr/r1/j1/shots/03-q1.png, $SP/uxr/r1/j1/shots/05-q2.png, $SP/uxr/r1/j1/shots/11-q3.png, $SP/uxr/r1/j1/shots/15-q5.png

Fix: modules/overview/setup/view.js styles (lines 78-90, 274): put "Question 2 of 7" on the progress row and drop the separate .su-count line (-30 px); hide .su-emoji below 430 px wide as the view already does at its smallest size (-52 px); .su-card top padding 14 px; show an "Our guess: ..." line under a box only when the screen's own help has not already said it. With j1-q2-other-money and j1-ss-young this brings Continue above 844 px on every question screen with nothing open; add that as a check for kind "form" in qa/first-view.mjs (OPTIONAL.md R1 already asks for "Save wholly above 844 px").

Files: modules/overview/setup/view.js, qa/first-view.mjs

## j1-goals-on-track  (sev 3, reach few, effort S, value 6.0)
**"1 goal: all on track" for an emergency fund at 1.1 of 6 months with nothing going in**

Evidence: Your plan row "Your goals / 1 goal: all on track." and the Dashboard tile "1 / Goal / all on track". Riley picked two goals on question 7 (Paying off debt, An emergency fund). The one stored goal is the emergency fund: target $12,600, $2,400 held, $0 a month, no date; the same pages say "About 1.1 months ... Aim for 6" and "$9,600 more reaches 6 months". $SP/uxr/r1/j1/shots/38-your-plan-2.png

Fix: A goal with no date and no monthly amount reads "not started: no monthly amount yet", never "on track". With one goal, name it: "Emergency fund: $2,400 of $12,600". Count the debt pick as a goal row: "Paying off debt: done by August 2028".

Files: modules/overview/plan/words.js, modules/overview/dashboard/view.js

## j1-od-plan-after-questions  (sev 3, reach app, effort M, value 6.0, OWNER DECISION)
**Five steps stand between the first answer and Your plan, and three of them only repeat it**

Evidence: After the questions the result screen says "about 10 more minutes" and lists five steps before "Then: your whole plan on one page" (not a link). Of Riley's five steps only "Your debts" changed anything: the month step repeated the result tile, the emergency fund step said "Read it, then go on. Nothing to type here.", the retirement step said "We don't know yet". First answer after 29 taps and 11 screens; Your plan after 41 taps and 18 screens. $SP/uxr/r1/j1/shots/27-reveal-2.png

Fix: The owner's call, because it changes the 2026-11-06 path. Keep one path and Next on every page, but let the result screen end with a filled "See your plan ›" and make the steps the rows of Your plan (each row already opens its step and leads back). The step bar then counts only steps with something to decide ("Step 1 of 2: your debts"). Smallest version, inside today's rule: turn "Then: your whole plan on one page" into the link "See it now, with our guesses ›".

Files: modules/overview/setup/view.js, modules/overview/guide/frame.js, modules/overview/plan/view.js

## j1-restson-line  (sev 2, reach many, effort S, value 6.0)
**The first line of the page is grey small print about guesses, and it disagrees with the page**

Evidence: "Some of this uses our guesses: insurance and health. ›" is the first thing on the Dashboard (y=80, above "Hi Riley." at 152), Expenses (364), Emergency fund (306) and Will the money last? (338). On Expenses it names one thing while the tile under it says "about $1,950 of it our guesses for now"; on Emergency fund the card under it says "Most of the bills you have to pay are our guesses for now". $SP/uxr/r1/j1/shots/28-step-month-top.png, $SP/uxr/r1/j1/shots/34-step-cushion-top.png, $SP/uxr/r1/j1/shots/45-returning-first.png

Fix: core/ui/dom.js:172 and where the shell places the line: draw it after the page's headline card (OPTIONAL.md R4: guess marks come fourth, after headline, sentence and button) and word it as a count that matches the page: "6 of the figures behind this are our guesses ›". One change reaches every page that opts in.

Files: core/ui/dom.js, core/app.js

## j1-btn-text-gap  (sev 2, reach many, effort S, value 6.0)
**Buttons touch the text next to them (0 to 1 px) on three of the five step pages**

Evidence: Emergency fund: "Type your bills on Expenses ›" ends at y=631 and "The target is 6 months of the bills you have to pay." starts at 631. Will the money last?: "Check the numbers behind this ↓" ends at 779, "Retirement starts in 2067 ..." starts at 779. Pay off debts: the help "highest rate first costs the least ..." runs into "Save plan" (806). In the step card "Show me where" (y=208) and "Done? Go to Next ↓" (y=203) sit 5 px apart on one row. $SP/uxr/r1/j1/shots/31-step-debts-top.png, $SP/uxr/r1/j1/shots/34-step-cushion-top.png, $SP/uxr/r1/j1/shots/35-step-retire-top.png

Fix: core/ui/base.css, one rhythm rule: ".btn + p, .btn + small, .btn + .muted, button + p { margin-top: 10px }" and ".help + .btn, .help + button, .field + .btn { margin-top: 12px }". In modules/overview/guide/frame.js give the two text buttons' row "align-items: center".

Files: core/ui/base.css, modules/overview/guide/frame.js

## j1-guide-toast  (sev 2, reach many, effort S, value 6.0)
**"Show me where" pins a note to the bottom that repeats the whole task, already out of date**

Evidence: On the month step "Show me where" scrolls 728 px, opens "See or change each bill" and fixes a 95 px note to the bottom of the screen (still there after 7 s, covering a list row): "Your month. Read what is left each month at the top. Some bills are our guesses: open See or change each bill, then type yours or leave them." + OK. It says "at the top" after moving the person away from the top and "open ..." after opening it. $SP/uxr/r1/j1/shots/29-step-month-showme.png

Fix: modules/overview/guide/frame.js:155-157: the note says only what to do at the place shown, from a short per-step string of at most 12 words ("These are your bills. Tap one marked our guess to type yours."). It leaves by itself after 5 s or on the first scroll or tap. A step with no short string shows no note: the blue outline already shows where.

Files: modules/overview/guide/frame.js, modules/overview/guide/compute.js

## j1-verdict-gate  (sev 4, reach few, effort M, value 4.0)
**"Don't know something? We fill it in" and then the answer is held back until you type it**

Evidence: With 1 of 7 costs typed the result screen's tile is headed "Depends on your spending" (the figure, "about $450 spare", is in its small print), the month step repeats it, the emergency fund step says "About 1.1 months" and then "isn't known yet", Your plan says "this waits for yours" over seven grey dots. After two more boxes (groceries 300, eating out 250; 4 of 7 still our guesses) the same screens say "Your month works. ...", "$545 / Left over each month / ● Money to put to work" and "1.2 months ... Enough for now; build it to 6 months once the costly debt is paid." Nothing had said the answer was two boxes away. $SP/uxr/r1/j1/shots/26-reveal-top.png against $SP/uxr/r1/j1/shots/42-after-todo1-save.png

Fix: (1) No headline without a figure: SPARE_WAITS (modules/overview/dashboard/compute.js:82) becomes "About $450" with the label "Left over each month, by our guesses" and the usual guess mark. (2) Show the verdict sentence whenever it is the same at both ends of the guess range, with "probably": "Your month probably works: about $450 left." (3) Where the app still holds back, say the price: "Type 2 more of your 7 costs and this is yours, not ours ›" (the count comes from the rule at modules/overview/setup/compute.js:2987). (4) The same words on the result screen, the month step, the emergency fund step and Your plan.

Files: modules/overview/dashboard/compute.js, modules/overview/setup/compute.js, modules/overview/setup/view.js, modules/overview/plan/compute.js, modules/balance/liquidity/view.js

## j1-reveal-headline-guess  (sev 4, reach few, effort M, value 4.0)
**The first big number is $11,200, and $12,000 of it is a car the app guessed**

Evidence: Riley typed $900 checking, $1,500 savings and $3,200 on cards and left the car blank. The largest figure on the first answer screen: "$11,200 / What you own, minus what you owe / Partly our guesses. You own about $14,400 and owe about $3,200." It is also the first row of Your plan ("You own $14,400 and owe $3,200.") and the first tiles under the Dashboard card ("$11,200 Net worth", "$14,400 You own"). On Emergency fund the car is listed "Car / Vehicle / $12,000" with no guess mark. $SP/uxr/r1/j1/shots/26-reveal-top.png, $SP/uxr/r1/j1/shots/37-your-plan-top.png

Fix: When our guesses are more than half of "what you own": (a) the sub-line names it: "Mostly your car, which we guessed at $12,000. In the bank: $2,400. Owed: $3,200."; (b) the tile moves after the month, debt and emergency fund; (c) balance/liquidity marks the guessed row "our guess" like every other page; (d) a quiet way out on the tile: "Not sure what the car is worth? Leave it out ›".

Files: modules/overview/setup/view.js, modules/overview/plan/compute.js, modules/overview/dashboard/view.js, modules/balance/liquidity/view.js

## j1-plan-next-already-done  (sev 4, reach one, effort S, value 4.0)
**"What to do next" tells Riley to make the debt plan Riley has just saved**

Evidence: Step 3 confirmed "Plan saved: $100 a month on top of the required payments" and the top of Your plan says "In short: debt-free by August 2028". The to-do list on the same page says "2  Make a plan to pay off what you owe ›". The link opens a second guide whose page says "3 of 3 steps done from what is already in your plan / Guide finished". It was still listed after the bills were typed. $SP/uxr/r1/j1/shots/38-your-plan-2.png

Fix: modules/overview/setup/compute.js:3033 (FOCUS_GUIDE at 2746): leave a focus guide out when its guide is finished or plan.debtPlan is saved. In its place show the real-life act: "Pay $190 a month on your card: debt-free by August 2028" (opens Pay off debts). Never send a person from the end of one guide into another.

Files: modules/overview/setup/compute.js

## j1-retire-nonanswer  (sev 4, reach few, effort M, value 4.0)
**Step 5 of 6 tells a 24-year-old "We don't know yet" three times and offers a button that leaves the path**

Evidence: Top card: "Your retirement savings are not in the plan yet, so this page cannot say whether the money lasts." Headline: "We don't know yet". Lede: "You haven't told us about retirement savings, so we can't say ...". Then "2 things are not counted yet: retirement saving and the $345 left over each month.", a filled "Add what you own ›" (to Net worth, where Riley has nothing to add) and "Check the numbers behind this ↓" (there are none). The same non-answer is a tile on the result screen ("Not known yet ... tick Retirement on the next screen."), a row of Your plan and a row of the Dashboard. Riley ticked Checking, Savings and A car on "What do you have?" (so: none). A household that states it has nothing saved (renterDebt) gets the same headline. $SP/uxr/r1/j1/shots/35-step-retire-top.png

Fix: For nothing saved: headline "Nothing saved for retirement yet"; one sentence "At 24 that is common. $100 a month from now would be about $X at 65 in today's dollars."; chips "$50", "$100", "$200 a month" that redraw the sentence without saving; on the path the filled button is the shell's Next and "I do have some: add it ›" is a quiet link. Treat an answered "What do you have?" without Retirement as nothing saved (no "You haven't told us", no "tick Retirement on the next screen"). Result tile: "Nothing saved yet / Retirement / Normal at 24. Step 5 shows what starting now does."

Files: modules/retirement/projection/view.js, modules/retirement/projection/compute.js, modules/overview/setup/view.js, modules/overview/guide/compute.js

## j1-step-names  (sev 2, reach few, effort S, value 4.0)
**Every step has three names**

Evidence: The list on the result screen says "Your month", the top bar says "Expenses", the card at the foot says "See what's left each month". Likewise "Your debts" / "Pay off debts" / "See when your debts are gone"; "Your retirement" / "Will the money last?" / "See if your money lasts"; "This year's tax" / "Federal estimate" / "See this year's tax: refund or bill".

Fix: modules/overview/guide/frame.js: while the address holds ?guide=plan, the top bar shows the step's name ("Your month") and the foot card's small heading is "Step 2 of 6 · Your month". Page titles stay as they are off the path.

Files: modules/overview/guide/frame.js

## j1-leftover-figures  (sev 2, reach few, effort S, value 4.0)
**One figure, four values in five minutes, one of them explained**

Evidence: Left over each month: "about $450 spare" (result screen, month step), "the $345 left over each month" (retirement step), "about $350 spare" (Your plan), then "$545". Only the last says why ("and the $100 a month extra on Credit cards"). $345 and "about $350" are one number rounded two ways.

Fix: One rounding for this figure everywhere ("about $350"). When it moves because of what the person just did, the next page that shows it says why once: "About $350 left: $100 less than before, now going to your card."

Files: core/format.js, modules/overview/plan/compute.js, modules/retirement/projection/view.js

## j1-words  (sev 2, reach few, effort S, value 4.0)
**Nine wording slips that made Riley stop**

Evidence: (1) "Check if Riley's job matches retirement saving" (to-do on Your plan and the Dashboard's filled button). (2) "The move below comes first, ..." on the result screen, where no move is shown below. (3) "In all, about a month  $2,860". (4) "Got it: $2,400 saved and invested in all." (nothing invested). (5) Card heading "Family and retirement" for "Just me". (6) "Net worth" on one Dashboard tile; everywhere else "What you own, minus what you owe". (7) "How much, and by when?" asks no date. (8) Three links in a row: "Just want one answer?", "Just exploring? Go to the dashboard ›", "Just looking? See a pretend family's plan ›". (9) "Itemized deductions / standard is better" on the tax step.

Fix: (1) "Ask if your employer adds money when you save for retirement" (another household already gets "Get all of your employer's match"). (2) "Your month works. Next: the card, then a bigger emergency fund." (3) "A month, in all" / "about $2,860". (4) "Got it: $2,400 in the bank." (5) "Retirement". (6) "What you own, minus what you owe". (7) "How big should it be?" (8) "One quick answer", "Skip the questions: open the app ›", "See an example plan first ›". (9) "Deductions / the standard one is best for you".

Files: modules/overview/setup/compute.js, modules/overview/setup/view.js, modules/overview/plan/compute.js, modules/overview/start/view.js, modules/overview/dashboard/view.js

## j1-howoften-drop  (sev 3, reach one, effort S, value 3.0)
**Typing your pay switches off the "a year" the app had assumed, and Continue bounces**

Evidence: With the box empty: "$ 61,000" in grey and "That's about $5,083 a month." (a year assumed). After typing 48000 the line becomes "Tap how often it comes." in the same quiet grey and no chip is on. Continue, two screens down, answers with an amber note "How often does $48,000 come? Tap one under How often: ..." and "Show me ↑"; tapping "A year" moves the page back up 462 px. Cost: 2 extra taps and 2 scrolls. $SP/uxr/r1/j1/shots/08-q2-mid.png

Fix: modules/overview/setup/view.js:878-879: when a typed amount is $12,000 or more and no chip was chosen, turn "A year" on and say "That's about $4,000 a month. Paid some other way? Tap how often." Under $12,000 keep asking, but put the "How often" chips directly under the box and show the ask in the amber "attention" style straight away.

Files: modules/overview/setup/view.js

## j1-q2-other-money  (sev 3, reach one, effort S, value 3.0)
**The only money box on "What comes in?" is for other money, before a pay box exists**

Evidence: Before a tile is tapped the screen shows "Tap the one that fits you. Amounts are before tax." and one box: "Any other money coming in each month? / A month / $". Riley took it for the pay box. Tapping "I work" then grows the page by 663 px above it (layout shift 0.23) and Continue ends at y=1,586. $SP/uxr/r1/j1/shots/05-q2.png, $SP/uxr/r1/j1/shots/06-q2-work.png

Fix: Fold the block behind one quiet row under the pay answers: "+ Other money coming in (side work, rent, child support)" (a "More details (optional)" fold; it opens itself when it holds a figure). Scroll the new pay block into view when "I work" is tapped.

Files: modules/overview/setup/view.js

## j1-debt-one-tap  (sev 3, reach one, effort S, value 3.0)
**The best advice in the app is small grey text you cannot tap**

Evidence: Pay off debts: "Debt-free by October 2031 ..." and under it, small and muted, "$100 more a month would end it 38 months sooner and save $1,425 of interest." To act on it Riley had to find the box "Extra each month, on top of the required payments", type 100 and tap "Save plan". With one card the page still shows "highest interest rate first", an "Order" list and the help "any amount; the freed payment of each finished debt rolls onto the next". The top says "to keep this plan, tap Save plan", the foot says "or go on: nothing is lost". "When each debt ends" shows a green tick beside a debt that ends in 2028. $SP/uxr/r1/j1/shots/31-step-debts-top.png, $SP/uxr/r1/j1/shots/32-step-debts-saved.png

Fix: Chips before the box (the app's own rule, OPTIONAL.md R23): "+$50", "+$100", "+$200 a month", "Type my own"; each shows its date at once ("+$100: done August 2028, saves $1,425") and saves with the green line and Undo. With one debt hide "Order" and "highest interest rate first"; help becomes "Any amount helps." Show "Save plan" only after a change. Use a calendar mark, not a tick, for a debt still owed.

Files: modules/debt/payoff/view.js

## j1-reveal-layout  (sev 3, reach one, effort S, value 3.0)
**On the first answer screen the way on is a screen and a half down, and the tiles wrap to nine lines**

Evidence: "What's next" starts at y=858 and the filled "Next: Your month ›" is at y=1,287 on an 844 px screen. The two half-width tiles are 157 px wide and 206 px tall at 390 px ("Depends on / your spending / Left over each / month / With our spending / guesses: about $450 / spare. Type yours › / ● Our guesses for / now"); at 320 px they are 96 px wide and up to 224 px tall. "● Our guesses for now" is printed three times. $SP/uxr/r1/j1/shots/26-reveal-top.png, $SP/uxr/r1/j1/shots/27-reveal-2.png, $SP/uxr/r1/j1/shots/50-reveal-320.png

Fix: Draw the four answers as rows like the Dashboard's (name and one line on the left, figure on the right, a dot), put the filled Next directly under them, and fold the numbered list into one line under the button: "5 short steps, about 10 minutes: month, debts, emergency fund, retirement, tax". One guess note for the card, not one per tile.

Files: modules/overview/setup/view.js

## j1-plan-dots  (sev 3, reach one, effort S, value 3.0)
**Your plan shows seven grey dots where the Dashboard shows green and amber**

Evidence: After the bills were typed the Dashboard rows are green ("Left over each month $545") and amber ("Emergency fund 1.2 months"); Your plan shows the same two answers with dots of rgb(75, 85, 99), like all seven of its rows (class "pl-dot" with no ok/warn/bad). Other invented households do get colours on this page. $SP/uxr/r1/j1/shots/45-returning-first.png, $SP/uxr/r1/j1/shots/37-your-plan-top.png

Fix: modules/overview/plan/view.js:121 takes the dot from the same status the Dashboard uses for that row. A row that rests partly on a guess keeps its colour when the answer holds across the guess's range and shows the guess as a small "(our guess)" tag, not as a lost colour.

Files: modules/overview/plan/view.js, modules/overview/plan/compute.js

## j1-todo-back  (sev 3, reach one, effort S, value 3.0)
**The first to-do of Your plan opens "Question 6 of 7" and Save lands on the result screen, not the plan**

Evidence: "1  Type what you really spend" links to #/overview/setup/spend?back=done (the row lower down has &from=plan). The page is headed "Question 6 of 7". Save goes to "You did it, Riley. Here is your money so far.", where "Back to your plan ›" is at y=911, under the first screen: one more screen, one scroll and one tap than the design log's "lead back to it".

Fix: modules/overview/setup/compute.js:3030 and 3068: add &from=plan to these links when they are drawn on Your plan. In the question view, when back= or from= is present, drop "Question 6 of 7" and the progress bar and head the screen "Your spending".

Files: modules/overview/setup/compute.js, modules/overview/setup/view.js

## j1-finish-later  (sev 3, reach one, effort S, value 3.0)
**"Finish later" does not leave: it asks a question and scrolls its own button off the screen**

Evidence: On question 2 with 48000 typed and no "how often" chosen, tapping "Finish later" (top of the page) stayed on the page, scrolled down 921 px and showed "How often does $48,000 come? ... Or tap Finish later again to leave it out for now." The button to tap again is now 921 px above.

Fix: modules/overview/setup/view.js:470: "Finish later" always leaves at once and keeps the half-answered question as it stands (the page already restores taps and typing after a reload); Get started then says "Question 2 of 7: one thing left to tap".

Files: modules/overview/setup/view.js

## j1-better-guesses  (sev 3, reach one, effort S, value 3.0)
**The Dashboard asks a returning person to choose between the app's old and new guess**

Evidence: After Riley typed two bills the Dashboard shows a card: "Better guesses are ready / We now fill in figures from where you live and what you told us. Some of the figures we filled in for you before would change: Emergency fund to aim for / From $12,600 to $12,000 / Our new guess: 6 months of the bills you have to pay. / Nothing moves until you say so." with "Use the new guesses" and "Keep the old ones". Your plan already says "$9,600 more reaches 6 months ... ($12,000)".

Fix: A figure the app derives from the person's own entries (6 months of their bills) follows them without asking and says so once in green: "Your emergency fund target is now $12,000: 6 months of the bills you typed. Undo". Keep the card for guesses that replace a typical figure with a different typical figure.

Files: modules/overview/dashboard/compute.js, modules/overview/guesses/compute.js

## j1-start-promise  (sev 3, reach one, effort S, value 3.0)
**The first screen promises "About 20 minutes" and never says when the first answer comes**

Evidence: "A few easy questions, then a quick look at each step. About 20 minutes in all; stop any time. At the end: your whole plan on one page." Riley had ten minutes and nearly chose "Just want one answer?" instead. The first answer in fact comes right after the 7 questions: 23 taps at the least, 29 on this walk, a few minutes. $SP/uxr/r1/j1/shots/01-first-open.png

Fix: "7 quick questions, a few minutes, and you see where you stand. Then a short look at each part of your plan if you want it (10 minutes more). Stop any time." Same promise on the result screen.

Files: modules/overview/start/view.js

## j1-cushion-vs-debt  (sev 3, reach one, effort S, value 3.0)
**The app suggests a $12,600 emergency fund to someone with $2,400 and a 22% card, and says "card first" only later**

Evidence: Question 7, second screen: "That's $12,600: 6 months of the $2,100 in bills ... You already have $2,400 ...: 1.1 months so far, and we suggest 6." The Emergency fund step repeats the 6-month target three times and never mentions the card. Only after the bills were typed does a tile say "Enough for now; build it to 6 months once the costly debt is paid."

Fix: Where a debt above about 8% a year is in the plan, say it at both places from the start: "With a card at about 22%, one month of bills is enough for now. Pay the card first, then build to 6." Keep the stepper; the sentence is the advice.

Files: modules/overview/setup/view.js, modules/balance/liquidity/view.js

## j1-card-question  (sev 2, reach one, effort S, value 2.0)
**The card question starts with the figure people know least**

Evidence: "Tell us about each one / Start with what you pay a month." Boxes in order: "Paid a month", "Still owed", "Interest rate a year". Riley knows the balance, not the payment. Help under the first box: "Our guess: the month's interest plus 1% of what you owe, a usual minimum. The minimum, or what you usually pay." $SP/uxr/r1/j1/shots/18-q5-amounts.png

Fix: For cards ask "About how much do you owe on them?" first, then "What do you pay a month?" with chips "The minimum" (shows "about $90") and "Type my own". Help: "Not sure? Leave it: we use a usual minimum." Rate stays last with "It's on your statement."

Files: modules/overview/setup/view.js

## j1-ss-young  (sev 2, reach one, effort S, value 2.0)
**A 24-year-old who said "I work" is shown "Already retired" and four Social Security chips**

Evidence: Question 3 shows the chip "Already retired" and "Social Security: Estimate it for me / I have my statement figure / I already get it / I won't get any", then after the birth year "Social Security pays in full from 67. From 65 to 67 the plan pays your costs from savings.", a chip "67 (full Social Security)" and "About $2,057 a month from age 67 ...". The birth month is not needed but nothing says so. $SP/uxr/r1/j1/shots/11-q3.png

Fix: For someone who works and is under 55: one quiet row "Social Security: we'll estimate it (about $2,057 a month from 67) · Change" that opens the four chips; no "Already retired" chip when question 2 said "I work"; label the list "Month (optional)".

Files: modules/overview/setup/view.js

## j1-expenses-step  (sev 2, reach one, effort S, value 2.0)
**The month step: every bill row says its amount and name twice, and a yearly figure floats in**

Evidence: "Groceries / Our guess for now: tap to type yours · $400 every month · Groceries · a bill you have to pay / $400 / a month / Edit ›": 96 to 114 px a row, seven rows. Between the monthly tiles and the folds: "Next year about $35,800 once prices rise." $SP/uxr/r1/j1/shots/29-step-month-showme.png

Fix: Row: name, then one line with only what is new ("our guess: tap to type yours" or "you typed this"), amount on the right. Move "Next year about ..." into "How this is worked out".

Files: modules/cashflow/expenses/view.js

## j1-plan-layout  (sev 3, reach one, effort M, value 1.5)
**On Your plan "What to do next" is a screen and a half down and starts with homework**

Evidence: "What to do next" starts at y=1,346 of 2,783 px (1,330 to 1,610 for three other invented households); the only filled button, "Go to my dashboard", is at y=2,670. Its first row is "Type what you really spend" with 47 words under it. The page has 499 words and says "guess" 10 times and "not known" 3 times. $SP/uxr/r1/j1/shots/38-your-plan-2.png, $SP/uxr/r1/j1/shots/39-your-plan-3.png

Fix: Order: the "In short" card, then "What to do next" (three rows, one line of help each, real-life acts with amounts first: "Pay $190 a month on your card"), then "Right now". One quiet row for the homework: "Make this plan more exact: 4 of your costs are our guesses ›". Say "our guesses" once, in the "In short" card, and mark rows with a small tag.

Files: modules/overview/plan/view.js, modules/overview/plan/compute.js

## j1-emergency-page  (sev 3, reach one, effort M, value 1.5)
**The emergency fund step says a number, says it is not known, and says "type" and "nothing to type"**

Evidence: "About 1.1 months" and under it "... how many months your cash covers isn't known yet." The page's button: "Type your bills on Expenses ›"; the step's foot: "Read it, then go on. Nothing to type here." "About 1.1 months" appears twice, the 6-month target three times, a tile says "$0 / Investments you could sell", and a list "Money you can't easily touch" shows the guessed car. 1,917 px for two bank accounts. $SP/uxr/r1/j1/shots/34-step-cushion-top.png

Fix: First view: one stat ("About 1.1 months of bills in cash, by our guesses"), one sentence of advice (see j1-cushion-vs-debt), one quiet row "2 accounts count: $2,400 ›". Hide tiles that are $0 and the "can't easily touch" list unless it holds a retirement or college account. On the path the step's words and the page's button agree: both say "Nothing to type here" or both offer the bills.

Files: modules/balance/liquidity/view.js, modules/balance/liquidity/compute.js, modules/overview/guide/compute.js

## j1-spend-question  (sev 3, reach one, effort M, value 1.5)
**The spending question puts 110 words before its first box and hides the one figure a renter knows**

Evidence: "What do you spend in a typical month?": heading, help, a grey box "Leave out loan and card payments: we already have them ($90 a month) ...", two tiles, then the box, whose help repeats "everything except the loan and card payments we already have", then "The gray figures are what a household like yours usually spends: one adult renting in Ohio on about $48,000 a year." Rent is inside "Split it up (optional)", which grows the page by 1,134 px and also holds "How do you get health insurance?" and a line about spending "once you stop working". $SP/uxr/r1/j1/shots/20-q6.png, $SP/uxr/r1/j1/shots/22-q6-split.png

Fix: Ask what people know: first box "Rent a month" (or "Mortgage payment" for owners), then one line "Everything else: about $1,860, our guess for one adult in Ohio · Change" that opens the split. Say "leave out loan and card payments" once. Move the health-insurance chips and the stop-working line out of this fold to the pages that use them.

Files: modules/overview/setup/view.js

# Bold ideas

- **Three numbers, one answer in a minute.** Riley's first answer took 29 taps and 11 screens, and the first screen had to promise 20 minutes. The three figures a young renter knows (pay, rent, what is owed) are enough for a first verdict. How: Get started's filled button opens one screen with three boxes (pay, rent or mortgage, what you owe on cards and loans), each with a grey guess. The next screen is the Dashboard's own card: one sentence, three rows, one move. Under it: "Make it exact: 5 more questions". The seven questions stay as they are behind that row.
- **One answer card everywhere: sentence, three rows, one move.** The Dashboard a returning person sees ("Hi Riley. Your month works...", green and amber dots, one filled move) is the clearest screen in the app; the result screen and the top of Your plan say the same things worse, with tiles and grey dots. How: Draw the result screen after the questions and the top of Your plan with the Dashboard's card component and the same statuses. One compute, three places; the tile grid on the result screen goes.
- **"Probably" answers with a price tag instead of withheld answers.** The app invites blanks ("Don't know something? We fill it in") and then answers "Depends on your spending". Two typed boxes flipped every screen to a real verdict, and nothing said so. How: Every verdict carries one of two words, "probably" or nothing, plus a count: "Probably about $450 left. 1 of your 7 costs is yours; type 2 more and this is sure." A thin ring on the row fills as boxes are typed.
- **Suggestions you can tap.** "$100 more a month would end it 38 months sooner and save $1,425 of interest" was the most useful sentence of the walk and it was plain text. How: A shared helper in core/ui for a suggestion row: the sentence, an "Do this" outlined button, the green confirmation with Undo. Use it on Pay off debts (+$50, +$100, +$200), Emergency fund ("$200 a month reaches one month by June") and retirement ("$100 a month from now is about $X at 65").
- **A path that leaves out steps with nothing to decide.** Three of Riley's five steps said, in effect, "read it, then go on". They cost 7 screens and about 12 taps between the first answer and the plan. How: A step is on the path only when the person can decide something there today (a debt to plan, a bill to pay, a refund to fix). The others are rows of Your plan. Riley's path becomes: questions, your debts, your plan.
- **"Am I okay?" as a thing you can ask for.** It is the question a first-time person arrives with; search finds nothing for it and the eight quick tiles do not offer it. How: A ninth tile under "Just want one answer?": "Am I okay? / Three figures, one minute" (the quick start above), and the same phrase as a search alias for the Dashboard and Your plan.

# Keep

- The grey "our guess" figure in a box with "Leave it empty to use it, or type yours", and guesses that move with what was just typed (owed $3,200 changed the payment guess to $90).
- The green line on the next question that repeats what was heard, honestly: "Got it: about $2,900 a month. 6 of the 7 amounts are our guesses for now."
- Pay off debts: the headline moves as you type ("Debt-free by August 2028" at $100 extra) and the page offers the next step itself ("$100 more a month would end it 8 months sooner").
- Nothing typed is lost: a reload in the middle of a question kept every tap and figure, phone Back returned to Your plan at the same scroll place, and a half-finished setup opens on "Pick up where you left off".
- The returning Dashboard: "Hi Riley.", one verdict sentence, three rows with a green, an amber and a grey dot, one filled "Your next move", then "See your plan ›".
- Plain, kind questions with a way out on every one: "Do you owe money on anything? ... Most people do", "No, I carry a balance", "Not sure", "I only know what reaches my bank", "Skip: use our guesses".

# Coverage

Walked as Riley (24, renting, $48,000 pay, $2,400 in the bank, $3,200 on a card) on a 390 x 844 touch phone in the sandbox from a brand-new phone: Get started, all 10 question screens, the result screen, the five step pages (Expenses, Pay off debts, Emergency fund, Will the money last?, Federal estimate), Your plan, two of its to-dos, then closed the browser and reopened (Dashboard). Also: a real reload in the middle of a question, Finish later and a mid-setup return, the menu search with four words, numeric checks of the result screen and Your plan at 320 px and in dark, and Your plan's dots for three other invented households. Result: the goal was reached in part. "What should I do next?" was answered clearly, believably and actionably once, on Pay off debts (41 taps, 8 typed boxes, 18 screens to Your plan; first answer after 29 taps, 7 boxes, 11 screens; 11 scrolls to find a button; 1 real dead end; 3 phrases not understood). "Am I okay?" was not answered on the first pass: the result screen and Your plan held it back ("Depends on your spending", grey dots) and led with $11,200 that is mostly a guessed car; it appeared after two more typed boxes and is said best on the Dashboard. 52 screenshots taken, 27 read. Not covered: desktop width, the couple, children, self-employed and retired branches of the questions, "I only know what reaches my bank", debts other than cards, goals other than the emergency fund, the eight quick guides (fold opened only), the pretend family, Our guesses, Settings, pages off the path, pages that need the helper or the PC, and a real phone's keyboard (the kit only simulates its height). The log is $SP/uxr/r1/j1/walk.md.
