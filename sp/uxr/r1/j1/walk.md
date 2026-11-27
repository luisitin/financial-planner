# Riley's walk (j1) -- first open on a phone, 390 x 844, sandbox, commit d36c246

Riley: 24, renting, first job, some card debt, a little in savings. Not a finance person.
Goal: in about ten minutes, find out "am I okay, and what should I do next?".
Counting: T = taps, B = boxes typed, per screen and running.

## Screen 1 -- Get started (first open, plan: null) -- shots/01-first-open.png
- Expected: something that asks me who I am or shows me a start button.
- Saw: "Let's build your plan", a blue card "Start here / Build my plan / A few easy questions, then a quick look at
  each step. About 20 minutes in all; stop any time. At the end: your whole plan on one page." three ticks
  ("Rough numbers are fine", "Don't know something? We fill it in", "No bank logins or account numbers"), one filled
  "Let's go". Below: a fold "Just want one answer?", and two links "Just exploring? Go to the dashboard ›",
  "Just looking? See a pretend family's plan ›".
- First paint + settle: 1.9 s.
- Hesitation 1: "About 20 minutes in all". I have ten. Nothing says when the FIRST answer comes (after the questions?
  after 20 minutes?). I nearly tapped "Just want one answer?" instead because that is literally my goal ("am I okay?").
- Hesitation 2: three lines in a row start with "Just ...": "Just want one answer?", "Just exploring?", "Just looking?".
  "Exploring" versus "looking" -- which is which? I had to read both twice.
- No words I did not understand. One filled button. Good.
- Side trip (T1, then T1 to shut): opened "Just want one answer?": 8 tiles (Quick answer, Pay off what I owe, Spend less
  save more, Buy a home, Plan my retirement, Sort out my taxes, Protect my family, Big life change). "Pay off what I owe /
  Which first, and when you're free / 3 steps, about 10 minutes" is close to my goal, but "am I okay?" is not one of the
  eight. Shut it and tapped "Let's go" (T1). Running: T3, B0.

## Screen 2 -- Question 1 of 7 "Who is this plan for?" -- shots/03-q1.png
- Expected: my name, maybe my age.
- Saw: "Your first name" box, three tiles (Just me is already on), "Children who live with you" 0, "Which state do you
  live in?" (a list of 52, starts on "Choose..."), then Back / Continue / "Skip this question".
- Did: typed Riley (B1), picked Ohio (T2: open list, pick), Continue (T1). Running: T6, B1.
- Continue sits at y=953 on an 844 px screen: I had to scroll to find it (scroll 1). Nothing above the fold says there
  is more below except the cut-off "Which state do you live in?".
- No hesitation on the words. "For state income tax." is clear enough.

## Screen 3 -- Question 2 of 7 "What comes in?" -- shots/05-q2.png, 06-q2-work.png, 08-q2-mid.png, 10-q2-no-howoften.png
- Expected: "how much do you earn".
- Saw first: three tiles (I work / I'm retired / Not working now) and, right under them, "Any other money coming in each
  month? / A month / $" -- a money box for OTHER money, before any box for my pay exists.
- Hesitation 3: is that "$ A month" box where my pay goes? The heading "What comes in?" plus "Amounts are before tax."
  plus one bare money box reads as "type your pay here". I only understood after tapping "I work" that a new block opens
  ABOVE it.
- Tapped "I work" (T1): the page grew by 663 px in place (layout shift 0.23), nothing scrolled. New: "Who pays you"
  (An employer is on), "Pay before tax $ 61,000" in grey with "Our guess: typical full-time pay in Ohio. Leave it empty
  to use it, or type yours: it matters most.", "I only know what reaches my bank", "How often" (5 chips),
  "That's about $5,083 a month.", "Retirement plan at work?" Yes / No / Not sure.
- Typed 48000 (B1): shown as 48,000 (good). The line under the chips changed from "That's about $5,083 a month." to
  "Tap how often it comes." in the same quiet grey; no chip is on any more.
- Hesitation 4: I did not notice that line. I tapped "Not sure" for the retirement plan (T1), scrolled two screens down to
  Continue (y=1586, scroll 2) and tapped it (T1). An amber note appeared above Continue: "How often does $48,000 come?
  Tap one under How often: a year, a month, every 2 weeks, twice a month or every week." with "Show me ↑". The app had
  assumed "a year" for its own $61,000 guess, then stopped assuming it the moment I typed. Tapped "A year" (T1, the page
  jumped back up 462 px), scrolled down again (scroll 3), Continue (T1). Running: T11, B2.
- "Pay before tax": I know my salary from my offer letter, so fine; "I only know what reaches my bank" is a good way out.
- "Retirement plan at work? ... Like a 401(k) or 403(b)": "Not sure" exists. Good.
- A reload in the middle of this question kept everything I had tapped and typed (good).

## Screen 4 -- Question 3 of 7 "Your age, and when you'd like to stop working" -- shots/11-q3.png
- Green line on top: "Got it: about $4,000 a month before tax." (good: it heard me).
- Saw: Born (Month list + Year box), "Stop working at" 65 with - and +, a chip "Already retired", "Social Security" with
  four chips ("Estimate it for me" is on, "I have my statement figure", "I already get it", "I won't get any") and
  "Type the birth year above to see it."
- Typed 2002 (B1). New lines: "24 years old", "in 41 years (2067)", "Social Security pays in full from 67. From 65 to 67
  the plan pays your costs from savings.", a chip "67 (full Social Security)", and "About $2,057 a month from age 67, in
  today's dollars. A rough guide; your statement at ssa.gov is exact."
- Hesitation 5: I am 24 and I just said "I work". "Already retired", "I already get it" and "I have my statement figure"
  are not for me, and four Social Security chips made me wonder whether I was meant to look something up. I left it.
- The month was not needed (Continue worked without it) but nothing says so; I skipped it by luck.
- Continue at y=951 again (scroll 4). Continue (T1). Running: T12, B3.

## Screen 5 -- Question 4 of 7 "What do you have?" -- shots/13-q4.png
- Six tiles, "Tap all that apply. Amounts come next." Fits one screen, Continue in sight. No hesitation.
- Tapped Checking, Savings, A car (T3), Continue (T1). Running: T16, B3.

## Screen 6 -- Question 4 of 7 (second screen) "About how much is in each?" -- shots/15-q5.png, 16-q5-typed.png
- Saw: three money boxes, each already showing a grey figure (Checking $1,350, Savings $1,350, Your car $12,000) and
  under each "Our guess: a typical bank balance for someone aged 24 with your income." The top says "Leave a box blank
  and we'll use the gray figure: what's typical for someone like you."
- Typed 900 (B1) and 1500 (B1). I do not know what my car is worth, left it grey. The keyboard's Enter moved to the next
  box (good). Continue at y=915 (scroll 5), tapped (T1). Running: T17, B5.
- Small hesitation: the grey 12,000 looks a lot like a figure that is already filled in (same size, mid-grey).
- Green line on the next screen: "Got it: $2,400 saved and invested in all." (I have nothing "invested".)

## Screen 7 -- Question 5 of 7 "Do you owe money on anything?" -- (text only)
- "Tap all that apply. Most people do; it helps the plan put things in the right order." Kind. Tapped Credit cards (T1),
  Continue (T1). Running: T19, B5.

## Screen 8 -- Question 5 of 7 (second screen) "Tell us about each one" -- shots/18-q5-amounts.png
- "Start with what you pay a month. Leave the rest empty and we'll work it out." Then: "Do you pay the whole bill every
  month?" (Yes, every month / No, I carry a balance), "Paid a month" ($50 grey), "Still owed" ($1,600 grey), "Interest
  rate a year" (grey), each with an "Our guess: ..." line.
- Hesitation 6: the one number I know is what I owe (about $3,200). The screen tells me to start with what I pay a month,
  which I do not know off-hand (the minimum changes). And its help reads "Our guess: the month's interest plus 1% of what
  you owe, a usual minimum. The minimum, or what you usually pay." -- I read that twice and still was not sure whether to
  type the minimum or what I usually pay.
- Tapped "No, I carry a balance" (T1), typed 3200 in Still owed (B1). The grey guesses moved: paid a month $90, rate 22.4%.
  Left both. Continue at y=961 (scroll 6), tapped (T1). Running: T21, B6.

## Screen 9 -- Question 6 of 7 "What do you spend in a typical month?" -- shots/20-q6.png, 22-q6-split.png
- Green line "Got it: $3,200 owed in all."
- Saw, top to bottom: heading, "A rough number is fine. Pick the way that is easiest for you.", a grey box "Leave out
  loan and card payments: we already have them ($90 a month) and add them to the total below.", two tiles ("I know
  roughly what I spend / Add up what you pay" is on; "I know what's left over / What stays in checking"), a box "Your
  best guess for a normal month" ($2,770 grey), "Home, food, car, fun: everything except the loan and card payments we
  already have.", "The gray figures are what a household like yours usually spends: one adult renting in Ohio on about
  $48,000 a year.", a total "In all, about a month $2,860", "$2,770 our guesses + $90 loan payments", a fold "Split it up
  (optional) rent, food, car...", Continue at y=1060.
- Hesitation 7: the hardest question so far. I do not know what I spend. About 110 words stand before the first box, and
  "leave out loan and card payments" is said twice. The only thing I know exactly is my rent, and rent is inside the fold.
- "In all, about a month $2,860" reads oddly (the words are in the wrong order).
- Peeked at "I know what's left over" (T1): "How much does your checking go up in a normal month, before you move any to
  savings? ... Type a minus sign if it usually goes down, like -200. Not counting what comes out of your paycheck for
  retirement, or any extra you pay on debts." Too hard; went back (T1).
- Opened "Split it up (optional)" (T1): the page grew by 1,134 px to 2,359 px; seven boxes, plus a question I did not
  expect inside an optional fold ("How do you get health insurance?" four chips) and a line about retirement ("We'll plan
  on about $2,770 a month once you stop working ... Change it on the "Will the money last?" page.").
- Typed rent 950 (B1). Total became $2,900: "$950 you typed + $1,860 our guesses + $90 loan payments" (clear, honest).
- Continue is now at y=2,122, two and a half screens down (scroll 7). Tapped (T1). Running: T25, B7.

## Screen 10 -- Question 7 of 7 "What are you working toward?" -- (text only)
- Green line "Got it: about $2,900 a month. 6 of the 7 amounts are our guesses for now." (honest; good).
- Eight tiles. Tapped "Paying off debt" and "An emergency fund" (T2). Continue at y=904, just under the screen (scroll 8).
  Tapped (T1). Running: T28, B7.

## Screen 11 -- Question 7 of 7 (second screen) "How much, and by when?" -- (text only)
- Only the emergency fund is asked: "How many months of the bills you have to pay?" 6 with - and +. "Three to six months
  is the usual advice; more if your pay goes up and down." "That's $12,600: 6 months of the $2,100 in bills you have to
  pay and loan payments." "You already have $2,400 in checking, savings and cash: 1.1 months so far, and we suggest 6."
- Hesitation 8: $12,600 while I owe $3,200 on a card at 22%? The heading says "and by when?" but nothing asks when.
  Nothing is asked about "Paying off debt" (fine).
- The button now says "See where I stand" -- the first time the app promises an answer. Tapped (T1). Running: T29, B7.

## Screen 12 -- "You did it, Riley. Here is your money so far." -- shots/26-reveal-top.png, 27-reveal-2.png
- This is the first answer: after 7 questions over 10 screens, 29 taps, 7 typed boxes, 8 scrolls to reach a button.
- Saw: a green tick, the heading, then "Your real spending decides whether your month works, so it's the best figure to
  type next." Four tiles:
  1. "$11,200 / What you own, minus what you owe / Partly our guesses. You own about $14,400 and owe about $3,200. /
     ● Our guesses for now"
  2. "Depends on your spending / Left over each month / With our spending guesses: about $450 spare. Type yours › /
     ● Our guesses for now"
  3. "About 1.1 months / Emergency fund / By our guesses of the bills you have to pay. Aim for 6. / ● Our guesses for now"
  4. "Not known yet / Retirement / Add your retirement savings to see: tick Retirement on the next screen. / Add them ›"
- Hesitation 9 (mistrust): "$11,200"? I have $2,400 in the bank and owe $3,200. The big number is carried by a $12,000 car
  the app guessed and I never typed. "You own about $14,400" is not how I would describe myself.
- Hesitation 10: "Depends on your spending" is the headline of the tile I care about most. The real figure (about $450
  spare) is in the small print. The other tiles show their guess as the headline; this one hides it.
- Hesitation 11: "Not known yet ... tick Retirement on the next screen." I have no retirement savings; I said what I
  have. And "the next screen" is not the Next button below (that goes to "Your month").
- Hesitation 12: nothing here says whether I am okay. No sentence, no colour. My card debt (the thing I worry about, the
  goal I picked) has no tile of its own.
- "What's next" starts at y=858, under the first screen: "about 10 more minutes", five numbered steps, then "Then: your
  whole plan on one page". The filled "Next: Your month ›" is at y=1,287 (scroll 9). I wanted to jump to "your whole plan
  on one page" but that row is not a link.
- Tapped "Next: Your month ›" (T1). Running: T30, B7.

## Screen 13 -- Step 2 of 6, top bar "Expenses" -- shots/28-step-month-top.png, 29-step-month-showme.png
- The list called this step "Your month"; the top bar says "Expenses"; the card at the foot says "See what's left each
  month". Three names for one step.
- Top card: "Your plan · Step 2 of 6 / Your month. Read what is left each month at the top. Some bills are our guesses:
  open See or change each bill, then type yours or leave them. / You can leave any time. Your place is saved. / Show me
  where".
- Then "Some of this uses our guesses: insurance and health. ›" (but the tile below says "about $1,950 of it our guesses").
- Tiles: "$2,900 / Per month / about $1,950 of it our guesses for now" and "Depends on your spending / Left over / With
  our guesses, about $450 spare each month. Open "See or change each bill" to type yours." Then "Next year about $35,800
  once prices rise." Two folds: "Set your month in one number", "See or change each bill / 7 bills".
- Hesitation 13: nothing new here; it is the tile from the last screen again, still "Depends on your spending". And
  "Next year about $35,800 once prices rise." -- a yearly figure out of nowhere between monthly ones.
- No filled button on the first screen (Next is at y=971).
- Tapped "Show me where" (T1): the page scrolled 728 px, the fold "See or change each bill" opened (page 1,157 -> 2,203 px)
  and a note appeared fixed at the bottom of the screen repeating the whole task ("Your month. Read what is left each
  month at the top. ... open See or change each bill ...") with an OK button; it covered a row of the list and stayed
  more than 7 seconds. It told me to read "at the top" just after moving me away from the top, and to open the part it
  had just opened.
- The bills list: every guessed row reads like "Groceries / Our guess for now: tap to type yours · $400 every month ·
  Groceries · a bill you have to pay / $400 a month / Edit ›": the amount twice, the name twice.
- I did not type any bills (no time). Next is now at y=2,017 (scroll 10). Tapped (T1). Running: T32, B7.

## Screen 14 -- Step 3 of 6 "Pay off debts" -- shots/31-step-debts-top.png, 32-step-debts-saved.png
- THE useful screen. "Debt-free by October 2031 / $90 a month (the required payments), highest interest rate first: 4
  years 11 months and $2,103 of interest. / $100 more a month would end it 38 months sooner and save $1,425 of interest."
- Hesitation 14: the best sentence in the app is in the smallest, palest type, and I cannot tap it. I had to find the box
  "Extra each month, on top of the required payments", type 100 myself (B1), then tap "Save plan" (T1).
- "highest interest rate first" and the whole "Order" list mean nothing with one card. The help under the box, "any
  amount; the freed payment of each finished debt rolls onto the next", I did not understand.
- Typing 100 changed the headline at once: "Debt-free by August 2028 / $190 a month ($90 required, $100 more from this
  plan) ... 1 year 9 months and $678 of interest." (very good). After Save: "Plan saved: $100 a month on top of the
  required payments, highest interest rate first." twice (a green box under the button, mostly off screen, and a green
  bubble over the Order list).
- "to keep this plan, tap Save plan" above, "Tap Save plan to keep it, or go on: nothing is lost." below: is it kept or
  not if I do not tap?
- "Done? Go to Next ↓" (T1) then "Next: Emergency fund ›" (T1). Running: T36, B8.

## Screen 15 -- Step 4 of 6 "Emergency fund" -- shots/34-step-cushion-top.png
- "About 1.1 months / by our guesses of the bills you have to pay; target: 6 months" and right under it "Most of the
  bills you have to pay are our guesses for now, so how many months your cash covers isn't known yet." -- it says a
  number and then says the number is not known.
- The outlined button says "Type your bills on Expenses ›"; the card at the foot says "Read it, then go on. Nothing to
  type here."
- "About 1.1 months" is on the page twice, the 6-month target three times, plus a "$0 / Investments you could sell" tile
  and a list "Money you can't easily touch ... Car / Vehicle / $12,000" (the car I never typed, not marked as a guess).
  1,917 px for two bank accounts.
- Hesitation 15: should I build this up or pay the card first? The page does not say.
- "Done? Go to Next ↓" (T1), "Next: Your retirement ›" (T1). Running: T38, B8.

## Screen 16 -- Step 5 of 6 "Will the money last?" -- shots/35-step-retire-top.png
- "We don't know yet / You haven't told us about retirement savings, so we can't say whether the money will last. Add
  what you own to see. If you have no retirement savings yet, that is common; you can go on and come back." The top card
  says the same again. "2 things are not counted yet: retirement saving and the $345 left over each month."
- Hesitation 16 (dead-end feeling): I did tell it -- I have none. The filled button is "Add what you own ›" (I have
  nothing to add; it leaves the path). "Check the numbers behind this ↓" -- there are no numbers.
- Nothing here tells a 24-year-old what starting to save would do.
- "Done? Go to Next ↓" (T1), "Next: This year's tax ›" (T1). Running: T40, B8.

## Screen 17 -- Step 6 of 6 "Federal estimate" -- shots/36-step-tax-top.png (not read)
- "Nothing to pay or get back in April / About $3,580 of federal tax for 2026, and your paychecks take out about $3,580
  by December (estimated from your pay). That is about right: within a few hundred dollars of the tax." Clear.
- Six fold rows under it; "Itemized deductions / standard is better" is the first phrase in the walk I did not understand.
- "Finish: see your plan ›" at y=1,007 (scroll 11). Tapped (T1). Running: T41, B8.

## Screen 18 -- "Your plan" -- shots/37-your-plan-top.png, 38-your-plan-2.png, 39-your-plan-3.png
- GOAL SCREEN, reached after 41 taps, 8 typed boxes, 18 screens, 11 scrolls to find a button.
- "Your plan is ready, Riley / In short: debt-free by August 2028 and no big tax bill or refund. Some of this rests on
  our guesses." That one line is the nearest thing to "am I okay?" in the app, and it is good.
- Seven rows follow, every one with the same dark-grey dot: $11,200 again ("You own $14,400 and owe $3,200. Partly our
  guesses."), "Your month ... this waits for yours. With our guesses, about $350 spare." (it was $450 two screens ago; I
  worked out myself that my $100 extra to the card is the difference), debts, emergency fund, "Your retirement ... Not
  known yet", "Your goals / 1 goal: all on track." (I picked two goals, and my emergency fund is at 1.1 of 6 months with
  nothing going in), tax.
- "What to do next" starts at y=1,346, a screen and a half down:
  1. "Type what you really spend" (47 words of small print under it)
  2. "Make a plan to pay off what you owe"  <-- I did that three screens ago; the top of this very page says so.
  3. "Check if Riley's job matches retirement saving" (odd wording; and suddenly I am "Riley's job", not "you").
- The only filled button, "Go to my dashboard", is at y=2,670 of 2,783.
- The word "guess" is on this page again and again.

## Following "What to do next" once
### Screen 19 -- to-do 2 "Make a plan to pay off what you owe" -> "Step by step / Pay off what I owe" -- (text only)
- Tapped it (T1) because it looked wrong. The page says "3 of 3 steps done from what is already in your plan / Guide
  finished / Your loans and cards, their rates and the order to pay them are in your plan." with a filled "Open your
  payoff plan". So the app knows it is done and still lists it as the second thing to do. DEAD END 1 (a to-do with
  nothing to do). Phone Back (T1) returned me to Your plan at the same scroll place (good).
### Screen 20 -- to-do 1 "Type what you really spend" -> "Question 6 of 7: What do you spend in a typical month?"
- Tapped (T1). I am back inside the questions: the heading says "Question 6 of 7". For a moment I thought I had to redo
  questions 6 and 7. The split was open (2,307 px); Save at y=2,122 (scroll 12).
- Typed Groceries 300 and Eating out and fun 250 (B2), Save (T1).
### Screen 21 -- back on "You did it, Riley. Here is your money so far." -- shots/42-after-todo1-save.png
- Not Your plan: the result screen again, and I had to scroll to a filled "Back to your plan ›" at y=911 (scroll 13, T1).
- But the screen had changed completely: "Got it: about $2,700 a month. 4 of the 7 amounts are our guesses for now."
  "Your month works. The move below comes first, then a bigger emergency fund for surprises." Tiles: "$545 / Left over
  each month / ... ● Money to put to work" (green), "1.2 months / Emergency fund / of the bills you have to pay, in cash.
  Enough for now; build it to 6 months once the costly debt is paid. / ● Enough for now".
- THIS is the answer I came for ("your month works", "enough for now, pay the costly debt first"). Two typed boxes
  unlocked it. Before them the same screen said "Depends on your spending". Nothing had told me I was two boxes away.
- "The move below comes first": there is no move below on this screen (tiles, then "Back to your plan ›").
### Screen 22 -- Your plan again -- (text only)
- "In short: about $545 left each month, debt-free by August 2028 and no big tax bill or refund." Rows now show "$545 a
  month" and "1.2 months". To-dos: 1 "Check if Riley's job matches retirement saving", 2 "Make a plan to pay off what
  you owe" (still), 3 "Build your emergency fund to 6 months / $9,600 more reaches 6 months ...". All seven dots are
  still dark grey.
- Running total at the end of the walk: T46, B10, 22 screens.

## Coming back (browser closed, same phone opened again) -- shots/45-returning-first.png
- Opens on the Dashboard: "Hi Riley. / Your month works. The move below comes first, then a bigger emergency fund for
  surprises." Three rows with a green, an amber and a grey dot (Left over each month $545; Emergency fund 1.2 months
  "Enough for now; 6 months after the costly debt"; Retirement "Not known yet"), one filled button "Your next move: Check
  if Riley's job matches retirement saving ›", and "See your plan ›". This is the clearest screen of the whole walk: an
  answer, three facts, one move. I never saw it on the first visit.
- Above "Hi Riley." the very first line is grey small print: "Some of this uses our guesses: your credit card's rate and
  payment and insurance and health. ›".
- Lower: tiles "$11,200 Net worth / Partly our guesses" (the only place it is called "Net worth"), "$14,400 You own",
  "$3,200 You owe", "1 Goal / all on track". Then a card "Better guesses are ready / We now fill in figures from where
  you live and what you told us. Some of the figures we filled in for you before would change: Emergency fund to aim for
  / From $12,600 to $12,000 / ... Nothing moves until you say so." with "Use the new guesses" and "Keep the old ones".
  Hesitation 17: which do I pick, and why am I being asked? (Your plan already said $12,000.)

## Side checks
- Menu (shots/47-menu.png not read): "Find a page...", "Hide amounts", Dashboard, Your plan, Set up my plan, Step by
  step, four recent pages, "All 158 pages ›", then 18 topics.
- Search "debt": 23 results; "Pay off debts" is 9th, after Debts, Net worth, Update my balances, Account detail, Emergency
  fund, Asset register, Net worth projection, Balance sheet. Search "spend": Expenses is 5th, after How much to take
  out, Will the money last?, Withdrawal order, Roth conversions. Search "am i ok": "browse All pages" only.
- "Finish later" on question 2 with a pay typed but no "how often": it did not leave. The page scrolled down 921 px to
  an amber note "How often does $48,000 come? ... Or tap Finish later again to leave it out for now." -- and "Finish
  later" is at the top of the page, now off screen.
- Opening the app again in the middle of the questions: "Hi Riley. What would you like to do? / Question 2 of 7 / Build my
  plan / Next: what comes in. / Pick up where you left off" (good).
- 320 px and dark: no sideways scroll, nothing cut on the result screen or Your plan. At 320 px the two half-width tiles
  of the result screen are 96 px wide and 185 to 224 px tall.

## Counts
- To the first answer (the result screen after the questions): 29 taps, 7 typed boxes, 11 screens (the shortest possible
  route is 23 taps and the same boxes).
- To Your plan: 41 taps, 8 typed boxes, 18 screens (shortest possible: 29 taps).
- Times the action was below the first screen and I had to scroll to find it: 11 on the way to Your plan (8 of the 10
  question screens have Continue below 844 px: y=953, 1,586, 951, 915, 961, 1,060 or 2,122, 904; plus the result
  screen's Next at 1,287, the month step's Next at 971 or 2,017, the tax step's Finish at 1,007), 13 by the end.
- Dead ends: 1 real (a to-do that leads to "Guide finished"), 1 felt (step 5 "We don't know yet" with a filled button
  that leaves the path for a page where I have nothing to add).
- Words I did not understand: "Itemized deductions / standard is better"; "the freed payment of each finished debt rolls
  onto the next"; "the month's interest plus 1% of what you owe, a usual minimum". Words that made me stop: "carry a
  balance" (fine after a second), "Net worth" (one tile on the Dashboard).
- The same figure, four values in five minutes: left over each month "about $450" (result screen, step 2), "$345" (step
  5), "about $350" (Your plan), "$545" (after two more bills). Only the last change was explained.

## Did I reach the goal?
- "What should I do next?" -- yes, once, clearly: the debt step. "Debt-free by October 2031 ... $100 more a month would end
  it 38 months sooner and save $1,425 of interest", and the headline moving to August 2028 as I typed 100. Clear,
  believable (my own balance, a rate marked as a guess), and I can act on it tonight.
- "Am I okay?" -- not on the first pass. The result screen and Your plan held the answer back ("Depends on your
  spending", "isn't known yet", "Not known yet", seven grey dots) and led with $11,200 that is mostly a guessed car. The
  answer exists: it appeared after two more boxes ("Your month works ... Enough for now; build it to 6 months once the
  costly debt is paid") and is said best on the Dashboard, which a first-time person reaches last.
- Time: the questions are quick (about 4 minutes); the five steps took about as long again, and three of them (month,
  emergency fund, retirement) told me nothing the result screen had not. Ten minutes is possible only by not reading.
