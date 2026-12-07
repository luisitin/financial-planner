# Design log

Every design decision the owner made, so no future session re-argues it. Newest first.
Written by the design-review loop (`.claude/skills/design-review/SKILL.md`, launched with
`Design-Review.bat`) and by anyone who changes the look on purpose.

Format for an entry:

```
## 2026-11-26  Equity compensation asks first; Human capital says its worth in one short line and leads to life insurance (p5-equity-empty-form-wall, p5-human-capital-words, p5-pay-to-come-two-numbers)
Finding: with no grants Equity compensation opened on its name, an unexplained "vest" and a Kind list of tax terms ("Restricted stock units / Nonqualified options / Incentive options") with nothing for a person with no stock; Human capital's heading ran six lines at 320 px, "the rest of what you have" and "as an average job" confused, the amber "No life insurance" had no way on, and its $3,157,155 sat beside Salary's $4,377,000 with no word on how they differ.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Equity compensation asks "Do you get stock from your employer?", says what adding a grant shows, offers a quiet "No stock from work? Skip to Side income ›", names each kind in plain words first and short enough for a closed list on a phone ("Shares you get over time (RSUs)", "Options to buy shares (nonqualified)", "Options to buy shares (incentive)"), with "vest" explained in the help under the box and "e.g. 400" in the count box, the grant form still open (R20); Human capital opens "Your future pay is worth $3,157,155 today" (the exact figure kept) / "That is 95% of everything you both have, and no life insurance covers it yet." with one filled "Check your life insurance ›", rows end "for a job about as steady as most", "Saved now" reads "in savings and investments today", two ideas fold under "2 more ideas", and "How this is worked out" opens with Salary's added-up figure against this page's counted-down one.
Changed: modules/career/equity/view.js (hero, kind labels and help, placeholder, More on this names its pages, "What is the tax on a sale?"); modules/career/human-capital/compute.js (headlineShort, an addition; compute() and headline() unchanged), view.js, both READMEs; tests/uy-y6-equity-future-pay.test.mjs; pins in tests/un-n5-answer-first.test.mjs and both module tests; tests/first-view.known.json lowered (equity S17 12 to 0; human capital words 280 to 250, figures 11 to 10, S17 and S18 to 0).
Rule: an empty page whose list may not apply to everyone asks its question first and offers a quiet skip to the next page; a choice list names each option in plain words before the term; when two pages show different figures for the same thing, the shut "How this is worked out" names both and says why they differ.

## 2026-11-26  Dividends, Employer stock and Fees: a short start, and what is left out said (p6-dividends-unknown-yield, p6-employer-prefill, j54, j91, j49, j89)
Finding: on the investments fixture Dividends opened "About $14,267 a year in dividends and interest" with a yield beside it while VFFVX and ACME, with no yield on file, were counted as paying nothing, and compute's note named neither; its "A year" and "A month" tiles repeated the headline and the lede. Employer stock opened on an empty company form though Holdings held ACME, 500 shares at $180, and its first card was 60 words; Fees' empty card 52 to 55 words; Dividends and Fees had no "More on this", Employer stock's was two bare names.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "At least $14,267 ..." and no yield in the lede while a yield is unknown, one notice naming the holdings left out with an outlined "Type VFFVX's yield on Holdings ›" to that holding's form, and two tiles that say where the money lands ("In taxable accounts", "In retirement accounts"); Employer stock fills its boxes from the one holding outside the common-fund list, under a line that asks the person to tap Save if it is their employer's stock (several are named, none filled), a 37-word first card and the grants line under the company's form; Fees' empty lede in 22 words, where a fee is found leading "Set my own numbers"; "More on this" rows of questions on all three (the Federal estimate's row only when something is taxed each year). Employer stock's two folds became core/ui/more.js parts, so a save keeps its own section open.
Changed: modules/investments/dividends/view.js, modules/investments/employer-stock/view.js, modules/investments/fees/view.js, their READMEs and module tests; tests/uy-y5-invest-starts.test.mjs; tests/uo-o5-plain-tax-words.test.mjs (the notice's words and "At least" for a plan with VFFVX unknown); tests/first-view.known.json (the three pages' counts down to none). No compute.js changed.
Rule: a total that leaves out unknown parts says "At least" and names what it leaves out, with the way to fix the first; a box filled from what the plan already holds says why it is filled and is saved only by the person's Save, never claiming more than the plan knows.

## 2026-11-26  Side income and Small business say the same tax for the same money (uy-y4, one figure for one thing)
Finding: for the invented round 8 freelancer (78,000 a year of business pay, Colorado at 4.4%) Side income said to set aside $19,330.44 a year (state part 3,432.00) while Small business said the tax was $19,087.98 (state part 3,189.54); the federal parts agreed. Side income took the state's rate on the whole profit, Small business on the profit less half the self-employment tax.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Side income works its state part as Small business does: the state's rate on the profit less half the self-employment tax (half of it comes off income before adjusted gross income: Schedule 1 (Form 1040) line 15, IRC 164(f)), with the amount the rate is applied to kept as setAside.stateBase. Nothing new is drawn: the freelancer now reads "Set aside about $1,591 a month for tax from your $6,500" / "That is about 24% of each payment, $19,088 a year." (it said $1,611 and $19,330), the same year's tax as Small business. A household with no state income tax sees no change; the invented family's $30 a year comes from the Self-employment page's federal figure and is left to that page. Not taken: copying Small business's figure onto Side income, or working around the Self-employment page.
Changed: modules/career/side-income/compute.js (the state line and setAside.stateBase), README.md (the formula, its source and when the two pages can still differ), module.test.mjs (the state-part pin); tests/uy-y4-side-state.test.mjs (new); tests/uy-y4-fields-back.mjs (new), chained into tests/ua-a2-invariance.test.mjs and tests/uh-h4-side-income.test.mjs so their stored digests stand.
Rule: two pages that work the same tax on the same money use the same base for each part; where one page asks for more (months, premiums, retirement money), it may differ only by what was typed there, and its README says so.

## 2026-11-26  Irregular expenses, Cash-flow forecast, Bills: plain rows, a day that matters, ways on (p2-sinking-row-action-label, p2-forecast-lowest-day-trivial, p2-empty-intros-jargon, p2-next-names-drift, p2-recurring-generic-icons-no-dates)
Finding: an Irregular expenses row ended "Set aside ›", the headline's own verb, and was read as the monthly amount; its lede said "plus the one-time ones" with none listed; the page had no filled button and no way on. At the first-view clock the family's Forecast said "Your lowest day is Friday, November 13, with $15,700.", today itself, while February 1 sends $4,983 out; its How part opened "0 regular payments found in your bank files"; it had nowhere to go next. Bills drew 🧾 for every typed bill and its "More on this" rows named no page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Irregular expenses: "Track it ›" (aria-label "Note what is set aside for <name> and when it is due"), form boxes "Saved for this so far" and "Date it is due next", "· no date yet", the one-time clause only with a one-time cost, the savings-account advice moved to the end of the How part (or under the list), one filled "See what is left each month ›" to Budget, "More on this" to Bills and Subscriptions, a 34-word empty page. Forecast: when the lowest day is within a week of today and at least 95% of today's balance, the lede reads "Your cash barely dips. The biggest day out is Monday, February 1, 2027: $4,983 goes out." and the tile "Biggest day out" (headline unchanged); How starts "Built from 14 bills and pay items you typed and 1 debt payment."; "More on this" with two rows (Bills, Emergency fund; a third took the first view past 160 words, as did "On the right: what is left after that day.", now in How); a 32-word empty page. Bills: each typed bill shows its Expenses category's icon; the rows say Subscriptions, Cash-flow forecast, Expenses.
Changed: modules/cashflow/sinking-funds/view.js, README.md, module.test.mjs (pins moved in place); modules/cashflow/forecast/compute.js (biggestDayOut, addition only), view.js (lowIsToday, EMPTY_LEDE, WAYS_ON, RIGHT_COLUMN), README.md; modules/cashflow/recurring/view.js, README.md; tests/uy-y3-irregular.test.mjs; pins in tests/ue-e2-month-b.test.mjs, tests/uc-c3-empty-pages.test.mjs, tests/uf-f3-forecast.test.mjs; tests/first-view.known.json (three pages lowered).
Rule: a row's action names what a tap does in words no headline uses; a "lowest day" that is today is not an answer, so say the day that matters; a How part starts with what the person gave, not with a zero; every "More on this" row names its page as the menu does.

## 2026-11-26  House down payment: an owner reads what the income supports first, and the save-a-month hint is a button (j8-house-hero, p5-fold-label-late, p5-house-two-buttons)
Finding: a family that owns its home opened House down payment on "Your next home" and "Selling your house would leave about $92,200 ... Type a price below to see what your next home would cost you."; the answer to how much house the income supports ("Up to about $574,250", "Its payment a month $3,990") was only in the second card. On the empty plan "When you get there" said "Open “What you can save a month” above to see when you get there.", pointing at a shut line. The reviewer also said a blank "Work it out" did nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Your next home" stays (logged); with an income its sentence is "Your income supports a home of up to about $574,250, or $3,990 a month. Selling your house would leave about $92,200 after its loan and the costs of selling." (both figures mostHome(d)'s, the tiles' own home; the sale sentence word for word; without an income the old sentence stays). So the first view shows no more figures than before, while the sale covers the example home "Left over after buying" moves into "How the sale is counted" ("Left over after buying this home") and "When you get there" says "You have it: the sale covers the cash it takes.". The hint became an outlined small button "Add what you can save a month" beside "Goals" that opens the first form's "What you can save a month (optional)" line and puts the cursor in its box, writing nothing. The blank tap was not a bug: the price box is required and the browser holds it back with "Type the price of a home you have in mind."; a test pins it and nothing more was built.
Changed: modules/goals/house/view.js (heroWords state C, the When card, the sale list), README.md; tests/uq-q1-house.test.mjs and tests/uc-c3-empty-pages.test.mjs (the pinned words); tests/uy-y2-house-education.test.mjs (new).
Rule: a hint that points at a shut part is a button that opens it; a first card that adds a figure takes a repeated one off the first view in the same change.

## 2026-11-26  Education: the monthly that pays for college first, one filled button, More on this (p5-education-first-view, j48, j70, j92; S17, S18, S19)
Finding: Education opened on a 45-word paragraph of college prices; Cy's answer ($750 a month to cover it, $250 going in today, 37% covered) was in the second card; the only action, `Update "Cy's college"`, was outlined while the goal held $90,000 against the page's $118,000; with no children the first card was 54 words; the page had no "More on this".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a first card from coverAnswer/coverWords (compute.js, new; compute() unchanged): "To pay for all of Cy's college, put in about $750 a month" over "Today $250 a month goes in: with what is set aside, that covers about 37% of the $175,750 four years would cost." (several children: the sum "in all"; covered: "Cy's college is on track"; in college: what is still to pay and the next bill; all done: "College is paid for"; never "$0"). The prices paragraph and the rate 529 money grows at moved into "How fast prices rise" (moved, not deleted; a separate "How this is worked out" row would have made six rows on the first view). With one child to start, the child's card says "$4,000 set aside ("Cy's college")." The first child card's goal button is filled and names the amount when the goal differs (plannerDiffers): `Update "Cy's college" to $118,000`; later cards and "Add a new goal instead" stay outlined. No children: "Saving for college", the two prices in 30 words and a filled "Add your children on People ›". "More on this": "What does each child have saved? / Children's money" and "Do our other goals still fit? / Goals".
Changed: modules/goals/education/compute.js (coverAnswer, coverWords: additions), view.js, README.md, module.test.mjs; tests/uy-y2-house-education.test.mjs (new); tests/first-view.known.json (goals/education lowered: figs 14 to 13, S17, S18, S19 and hero gone).
Rule: a page that works out what to save leads with that monthly and what goes in today; the paragraph of background goes behind the row it belongs to; the first card's button is the filled one and names the amount it writes.

## 2026-11-26  Goals and Goal prioritizer give one answer: on track by one test, "short" only when the money is short (p5-goals-on-track-contradiction, p5-goals-short-vs-room, p5-goals-first-view, p5-goal-add-errors, j48, j70, j92)
Finding: for the invented family (2026-12-07) Goals said "You are about $1,897 a month short of what 3 of your 4 goals need to be on time." while Goal prioritizer said $1,239 a month is left after every goal; both right, counting different money (goalsBehind's need against the prioritizer's spare plus what already goes to goals). After "Use these amounts", which wrote Math.round ($866 against $866.27 needed), Goals said "Every goal is on track" over two amber "behind" pills, cents short. Goals had no filled button (S18), its empty card was 57 words (S19), the date box said "leave blank if there is no deadline", and the prioritizer's "More on this" was two bare page names (S17).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Use these amounts" sets whole dollars rounded up (monthlyToSet: $867), and Goals draws a goal under 50 cents short as on track (nearlyThere, the 50 cents its sentence already uses), compute() unchanged; when Goal prioritizer's money covers every dated goal and is the person's pay or own amount (goalsRoom), Goals' first card says "3 of your 4 goals need about $1,897 a month more than goes in now, and your plan has room for it." / "After every goal gets what it needs, about $1,239 a month is still left." (the prioritizer's tile says the same $1,239), neither amber nor green; otherwise the logged sentence, "To close the gap, ..." and the link words stay word for word. The way to Goal prioritizer is the page's one filled button ("See which goal to fund first on Goal prioritizer ›"; nothing behind: "See which goal comes first ›"; all reached: "See What to do with spare money ›"). The empty card is 37 words, the examples went into the name box's help, the date box says "Add a date to see what to put in each month.", and the prioritizer's foot is the kit's "More on this" ("Where should what is left go?", "What do we spend?"), its list titled "Suggested amounts" to stay within 160 words. Not taken: deleting the Japan line, the bar, "Tap Edit", renaming the chance fold (each logged or pinned).
Changed: modules/goals/goals/compute.js (nearlyThere, goalsRoom, roomWords: new exports only), view.js, README.md, module.test.mjs; modules/goals/prioritizer/compute.js (monthlyToSet: new export only), view.js, README.md, module.test.mjs; tests/uf-f3-round2.test.mjs (line 181 compares with monthlyToSet, and its import); tests/first-view.known.json (goals/goals S18, S19 and hero, goals/prioritizer S17 lowered to none); new tests/uy-y1-goals-agree.test.mjs.
Rule: a page that says "short" says it only when the money that pays the goals is short, by the same figures in the same words as the page that shares that money out; an amount the app sets for a goal is rounded so it never falls under what the goal needs, and a pill never contradicts the sentence above it.

## 2026-11-26  Money before 59½: an empty 401(k) is said to be there, the three ways one tap away when nothing comes out early, every answer ends on More on this (p7-early-empty, p7-early-ways, p7-early-end)
Finding: the renter was told "No 401(k) or traditional IRA is on file" while the plan holds a Work 401(k) at $0 (compute keeps only accounts with a counted balance above 0); the family read "Nothing comes out before 59½" over a card "Three ways to take money out early" and a part "Set my own numbers · no account"; the retired couple's page ended on the shell's row only, "More on this" being drawn in some states; the empty plan's first card was 42 words (S19); the states that do not apply had no filled button and no mark (S18).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: emptyPretax(plan), an addition beside compute(), reading balances as compute does (countedBalance); in kind "none" with such an account the hero reads "Nothing in your Work 401(k) yet" / "Work 401(k) is on file with nothing in it, so nothing would owe the extra 10% tax before 59½ yet." over the outlined "Update it on Net worth ›" (no account at all: the old words, which are true); kinds after, none and past mark the hero does-not-apply when it draws no filled button; in "after" the three ways open "How this is worked out" under "If you ever stop work before 59½, three ways avoid the extra 10%:", and with no account that can pay equal payments the part is not drawn and its one sentence joins the How part (elsewhere its status reads "none can pay them"); every state with an answer ends on "More on this", with page names under Withdrawal order and Roth conversions and no Roth row in "none"; the empty plan's sentence shortened to 30 words. Not taken: a shut row "If you ever retire before 59½ (3 ways)" (not an S4 title), hiding "Set my own numbers" in charged states, a filled "Add it on Net worth" for the renter.
Changed: modules/retirement/early-access/compute.js (emptyPretax: addition; the unknown lede), view.js, README.md, module.test.mjs (the unknown lede pin); tests/ux-x7-early.test.mjs; tests/first-view.known.json (retirement/early-access: S17, S18, S19 and hero gone, so its entry went).
Rule: a page never denies an account the plan holds; when an account is on file at $0 it says so ("on file with nothing in it"). Help that does not apply to the household now (ways around a charge it does not pay) is one tap away in How this is worked out, never a card under an answer that says nothing happens.

## 2026-11-26  Three buckets: the heading is the answer, one step to take, the years said in words (p7-buckets-title)
Finding: Bucket strategy's heading was "Three buckets" (the page's name) over its answer; the "Set my own numbers" status "2 in cash, 8 bonds" said no unit; no filled step followed (S18); "Keeping them full" was a card in sight and "More on this" a hand-drawn card of two outlined buttons with no questions (S17).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headWords from answerOf ("Keep about $381,900 in cash and bonds" for the family, "You need nothing in cash or bonds for now" for the retired couple, "Your savings fall short of N years of withdrawals", "No retirement years to plan for yet"), the sentence under it word for word; a filled "Which account pays first? ›" to Withdrawal order (kind none keeps "Will the money last? ›"); the status "10 years put aside" (the brief's "set aside" fails S3, which reads "set" as the person's state); "Keeping them full" as the last lines of "How this is worked out"; "More on this" through the shared helper with "What if bad years come first?" (Order of returns) and "What if markets repeat history?" (If history repeated). The bar card's title drops its savings figure ("When you retire (2055)"): the three buckets sum to it, and the headline's figure would otherwise take the first view from 12 to 13 figures. Not taken: a one-sentence caption under the bar (shareWords is tested and stays).
Changed: modules/retirement/buckets/view.js (headWords, yearsSetWords, KEEP_FULL: additions; hero, status, How part, links, bar card title), README.md; tests/ux-x7-buckets.test.mjs; tests/uh-h2-buckets.test.mjs (the status pin and the two withdrawal-row counts); tests/first-view.known.json (retirement/buckets: S17 and S18 gone, words 210 to 170). compute.js untouched.
Rule: a page's headline is its answer whenever it has one; the page's name heads only the states that cannot answer yet. A part's status says its unit in words, and never uses a word the state check reserves ("set", "guess", "fix", "filled").

## 2026-11-26  ux-x6 item 1: Financial independence, one honest line while it works (p7-fire-blank, p7-fire-ages)
Finding: while the careful age was worked out the page read "Stopping at [bar] [bar], the money lasts ... You would have about [bar] by [bar]" for about 1.5 s; once it landed the first card held four blocks (family 72 words under its headline), and nothing led on but the shell's row.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while waiting, the busy heading and one line, "This takes a moment: the plan is replayed through many good and bad runs of years.", over a hidden copy of the likely answer in the same grid cell (projection's heldWords, copied); no grey bar anywhere on the page; the savings line made with the answer; the first card is then the headline, one sentence ("Stopping at 67 (2 years past the 65 planned), the money lasts even in a bad run of years.") and the savings line (29 words); the Social Security line opens How this is worked out word for word, and the average-years sentence opens the line there that says what that age means; "More on this" last: How long to plan for, If history repeated, and Money before 59½ only for a stop before 60.
Changed: modules/retirement/fire/view.js, README, module.test.mjs; tests/ux-x6-fire-wait.test.mjs; tests/first-view.known.json (fire's line gone).
Rule: a sentence is never drawn with a figure missing, not even as a grey bar: while it is worked out the line says so in words over a hidden copy of the answer, and the copy goes when the answer lands; the first card says one sentence of the answer's kind, and a second answer (the average-years age) is one tap away beside what it means.

## 2026-11-26  ux-x6 item 2: Year by year, no ledger of nothing; the next step in the hero (p7-cf-empty, p7-cf-intro, p7-cf-nextlink)
Finding: for a plan with nothing saved the page said it could not answer and then drew 31 years "of spending not covered"; "Tap a year to change it." did not say what a tap shows; the family and the retired couple had no filled button and no way on but the shell's row.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: under "we can't say yet" the hero and "Change the view" stay as they are and the ledger, unchanged, is one shut part "How this is worked out · 31 years" opening with "Nothing is saved yet, so each year below counts only what comes in against what you plan to spend.", every year inside it (no part inside the part), open by itself for a change, the open year or a green line; the answer known, the hero's filled "Which account pays first? ›" to Withdrawal order; the tap line "Tap a year to see more, or to change it: spend more or less, or add money in or a cost that happens once."; "More on this" last: If history repeated, Will the money last?.
Changed: modules/retirement/cash-flow/view.js, README, module.test.mjs; tests/ux-x6-cash-flow.test.mjs, tests/ux-x6-words-back.mjs (chained into the y2 and year-change digests); tests/first-view.known.json (cash-flow's line gone).
Rule: a page that cannot answer folds its working behind one tap, never deletes it, and opens it by itself when it holds a change or a green line (R9); a ledger's tap line says what the tap shows and changes in the chips' own words.

## 2026-11-26  Refinance compares like with like first; Mortgage's what-if is its one step; What lenders see's next step filled (p4-refi-default-term, p4-refi-figures-ghost, p4-mortgage-headline-static)
Finding: Refinance's term box started at 30 for a loan with 19 years 2 months left, so the invented family's first compare read "$475 less a month, but $86,476 more interest and 10 years 10 months longer." and a layperson read "refinancing costs $86k"; the blank-costs tile said "Type the closing costs under “The figures”" for a part drawn below the answer; typing an extra on Mortgage left the top alone and added a tile far below, under a card titled "What if" with hard help; Mortgage had no filled button, a renter's Mortgage and Refinance drew none unmarked, and What lenders see drew its next steps outlined (kit j66, S18).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Refinance's term box starts at the years left (sameEndYears: 230 months is 19), its help says what 30 years would do instead, and the hero's muted line says the years left; the green "Compared" line and the both-sides headline stay; the tile says "in “The figures” below". Mortgage gets one filled "Try paying a little extra" in the hero that brings the what-if into view with its box ready and writes nothing, a hero line "With $200 more a month: paid off in January 2043." while an extra is typed (the headline itself never changes), the card "What if I pay more?" and help that says nothing is saved here; a renter's hero is marked does-not-apply. What lenders see draws "Open my payoff plan" and "Add your debts" filled. Not built: dropping the green Compared line (design log 2026-11-26) and changing the headline to the extra's date (a headline states what is true if nothing changes).
Changed: modules/debt/refinance/compute.js (sameEndYears, a new export only; compute() unchanged), view.js, README.md, module.test.mjs (the muted line's new words, the tile's new words, two tests type 30 into the term box as they always compared); modules/debt/mortgage/view.js, README.md; modules/debt/ratios/view.js, README.md, module.test.mjs (one filled, "Open my payoff plan"); tests/ux-x5-home-loan.test.mjs; tests/first-view.known.json (debt/mortgage, debt/ratios, debt/refinance: S18 gone).
Rule: a what-if's first value compares like with like (the same end date, the same amount) and its help names the other common choice and what it does; a what-if's answer is said in the hero beside the headline, never in place of it; a page whose only step is a what-if box gets one filled button that brings the box into view and writes nothing.

## 2026-11-26  Digital assets and Legacy goals open on the answer (p10-01, p10-06, p10-11, j52, S17)
Finding: Digital assets with one account opened on "0 of 1 Accounts with a plan" beside "2 Still to plan" (two out of one) and no answer; Legacy goals opened on "$0 The plan should keep", its answer in a second card and an outlined "Goal seek"; Legacy's empty card was over 40 words in four households; Digital assets' last "More on this" row said "One packet to print", not the page's name.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a hero whose heading is the answer and one filled step on both pages; Digital assets names the account nobody could get into ("Nobody could get into Ana's main email yet", "Also worth adding: password manager.", "Plan the way in: Ana's main email"), its marks in words in pills; Legacy goals' heading is the verdict word for word ("Your plan leaves about $871,000 in 2085: enough." with "Write down who gets what ›"; short or running out, the changes and "What would close the gap? ›"), then the tiles "You want to leave" and "Left to keep in savings" ("the home covers it"). Not taken: a tile "1 account, no plan yet" (the heading says it), "Find the most I can leave" for Goal seek (it finds the change that reaches a goal), the disclaimer moved into Who gets what (that row is drawn only when the plan can be pictured).
Changed: modules/estate/digital/view.js, modules/estate/legacy/view.js (views only; both computes untouched), their READMEs and tests, tests/ux-x4-estate.test.mjs.
Rule: a page with something on it opens on a hero whose heading is the answer, in words already used by its compute, with one filled step to what fixes it; a "More on this" row the step already goes to leaves the card; a row's last line is the page's menu name.

## 2026-11-26  Beneficiary audit: retirement accounts apart, the date left to you (p10-13, j52, S17)
Finding: "$192,700 could go through the courts before anyone gets it." counted 401(k)s and IRAs, which first follow the plan's own default; the form's "Checked against the provider's form on" was filled with today for a row never checked; the empty card was over 40 words; the last "More on this" row said "One packet to print".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the line splits the money ("$33,700 could go through the courts before anyone gets it; $159,000 in retirement accounts follows each plan's own rule."), never claiming where a retirement account goes; the date box starts empty with an "I checked today" chip under it and 16 px above Save; the empty hero in one 33-word sentence; the row says "If something happens to us". Not taken: "might not go where you want" (the courts sentence with "could" is the careful one already pinned).
Changed: modules/estate/beneficiaries/view.js (ledeOf gains an optional third argument; new retirementUnnamed), its README and tests, tests/ux-x4-estate-beneficiaries.test.mjs.
Rule: money a page says could go to the courts excludes what a plan's own rule sends elsewhere, and says only "each plan's own rule"; a date of a check a person did starts empty, with a chip for today.

## 2026-11-26  Health plan compare: the add form starts at four boxes, More on this names its pages (p10-10, p10-09)
Finding: with no plans the first screen was a seven-field form under the question, with no way to start small (p10-10); the Deductible help said "under The figures" as if a shut part were a place (p10-09); both "More on this" rows lacked their page's menu name (S17).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep the four boxes compute needs (name, premium, deductible, out-of-pocket maximum) and the HSA tick open, fold the share after the deductible and the employer's HSA money under the kit's "More details (optional)"; not taken from the reviewer: folding the deductible (a required box never folds), a new headline (log i2 chose the question), the coverage tier from the household (it would move figures).
Changed: modules/insurance/health/view.js (more: true on two boxes, moreHeld: false for a new plan, the Deductible help "the family deductible if the plan covers your family; type 0 if there is none", says "HSA and FSA" and "Policies"), its README, tests/ux-x3-health.test.mjs.
Rule: a new item's form opens on the boxes the answer needs; a page default (the 20% share) never holds the optional line open, and Save writes the same with that line open or shut.

## 2026-11-26  Cash-value model: the answer in words, the workings one tap away (p10-04, p10-01, p10-09)
Finding: empty, the page was a 52-word paragraph over "Add the policy"; filled, it opened on two tiles with no sentence ("$18,000 Cash in today", "-12.1% (a loss) Earned so far a year on $32,400 of premiums"), and "add under The figures: ..." sent the person to a shut row by its name; the first card was over 40 words in all four households (S19).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with no policy, "Is your whole-life policy worth keeping?", one 26-word sentence and the filled "Add the policy" opening Policies on whole life; with a policy, a hero per policy whose headline says the answer in words ("Bo's whole life has earned about 5.0% a year", "...: cashing in would pay less than the premiums paid", "...: cashing in today would pay about $20,000, before any tax" while the premiums paid are unknown, or the verdict sentence) over one lede with what cashing in gives after tax and "add 2 figures from the insurer"; no tiles; the warning never to cancel first stays in sight under a cash-in verdict; one filled button on the first view ("See what it has earned", "Compare keeping it with cashing in" or "Change the figures"), later policies' outlined and their verdict headlines start with the policy's name; the "If you keep paying ..." and "The other way, ..." paragraphs move word for word into one shut item part per policy, "How this is worked out". Not taken: open boxes under a new step heading and "Add my policy" (the 2026-11-26 entry chose the shut "The figures" opened by the filled button, and the button's words).
Changed: modules/insurance/cash-value/view.js (headlineOf, ledeOf exported), README.md, module.test.mjs (opening the workings writes nothing); tests/um-m2-insurance.test.mjs (the cash-value words); tests/ux-x2-cash-value.test.mjs (new). compute.js unchanged.
Rule: a page that answers about each item on file opens each item's card on its answer as a sentence that names the item; a figure whose tax is not yet known says "before any tax" beside it; the step names what to bring ("2 figures from the insurer"), never a shut row by its title.

## 2026-11-26  Auto, home, umbrella: the lawsuit gap as the headline, the arithmetic one tap away (p10-01, p10-02, p10-03)
Finding: with policies on file the page opened on two stat tiles and no headline; tile 1 ran to nine wrapped lines and the same $28,100 was said in the tile, in the 50-word "liability" check and in tile 2's caption; "Policy terms" was a hand-written fold with a 33-character status; on the empty plan "The checks" said "No renters insurance on file" though the plan knows nothing about where anyone lives.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a hero "A lawsuit could reach $28,100 more than your insurance covers" over one line ("It could reach $128,100, your net worth outside retirement accounts; your liability coverage is $100,000, the lower of car and home.", plus the assumed home limit when it is blank), "Your liability coverage is enough for what a lawsuit could reach" when nothing is left over, and "A lawsuit could reach $X; no car or home policy is on file" with only an umbrella; no tiles; the same one filled button under the headline; the liability check out of the list and its words whole in "How this is worked out · net worth and limits"; "Policy terms" an item part saying "home figures blank", "deductible blank" or "all entered", shut after a Save; no renters check on a plan with no account and no person. Not taken: reordering the checks (compute's order is digested), renaming the button, a new empty headline (chosen 2026-11-26).
Changed: modules/insurance/property/view.js, README.md, module.test.mjs (opening a part writes nothing); tests/ur-r2-insurance.test.mjs (the status words); tests/ux-x1-property.test.mjs (new). compute.js unchanged.
Rule: an answer page with figures opens on its answer as a headline in compute's own words, not on tiles that say the headline's figure again; a check the headline already says leaves the list and its arithmetic goes into "How this is worked out"; a check is drawn only from what the plan knows.

## 2026-11-26  The check-in waits for the balances, says what is left when finishing, and agrees with Update my balances (j7-nw-before-balances, j7-finish-unchecked, p1-monthly-month-and-bar)
Finding: on 2026-12-07 with balances typed 24 days before, the check-in's step 2 offered "Tap to save them." on the month's net worth from balances step 1 called "more than three weeks old", while Update my balances said "All 10 balances are from the last month."; the month could be finished with steps open and no word; the hero's bar had no label.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while step 1 is to do, step 2 is a plain row "Saved along with the balances in the step above." that opens Update my balances, whose own save writes today's totals (no pop-up, no stale save; compute.js untouched); with fresh balances the row still saves in place with its green line and Undo. The bar gains "0 of 4 done"; the hero's sentence is "About ten minutes; it keeps the whole app up to date." so the first view keeps its words. A month ended with steps open finishes from an outlined "Finish with 2 steps left", and its green line says "November check-in finished, with 2 steps not done: update the balances, save the month's net worth."; with none open the old words. Update my balances' headline is the balances' age in the rows' own words ("All 10 balances were last updated 24 days ago.", "Your balances were last updated between today and 24 days ago.", "2 of your balances have no date yet."), one lede, and its save notice counts an emptied box ("1 left empty and kept as it was"); with no account "No accounts to update yet.". Not taken: a "Not done" mark on skipped steps, "Net worth +$X since October", folding step 1's words.
Changed: modules/overview/monthly-review/view.js and README.md; modules/balance/update/view.js (ageHeadline, exported) and README.md; tests/uv-v6-checkin-agree.test.mjs; tests/uv-v6-words-back.mjs chained into tests/worked-balance-invariance.test.mjs ("page update" stays compared); tests/first-view.known.json (balance/update's S19 and hero gone).
Rule: a step is never offered as a save while the step it rests on is still to do: it says it is saved along with that step and opens that step's page; finishing with steps open says how many on the button and names them in the green line; two pages that judge the same dates by different rules say the age, never "recent" or "old" without it.

## 2026-11-26  Medicare answers first, Pensions says one tap (p8-medicare-first, p8-gate-two-voices, p8-pensions-income-note, p8-pension-add-ok)
Finding: every household met a 46-word lesson on Parts A, B, D and IRMAA under "Medicare at 65" before anything about them, and its own cost a month came after the sign-up list in a second card; Medicare's not-ready card was a 35-word sentence while every other retirement page shows the shared block; no filled button on Medicare's first view and "More on this" drawn as two bare buttons on both pages; Pensions told the retired couple about two taps in a 46-word first card ("tap Fill in Sam's pension, then Add pension: it is still counted once") and each pension's worth said "discounted at what safe bonds earn above inflation".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Medicare's headline is the cost a month for each person, from compute's own parts (new helper eachMonthly), "Medicare from 65 costs each of you about $436 a month" ("you" for one adult), with one sentence of its parts (the supplement marked "(our guess)" while it is the national average) and the surcharge; the sign-up list and late-penalty line stay in sight; the lesson moves word for word to the first lines of "How this is worked out"; one filled button in the hero, the next step (Lower the income surcharge, else Health costs before 65 while someone is under 65, else Will the money last?); with nobody on file "Medicare at 65", one sentence and "Add your birth dates ›"; not ready, the shared needs block under one purpose line. Pensions keeps h1 "Pensions" and the open form: one sentence and one tap in the lede, "Added as filled in, it is still counted once." under Add pension only after the fill, the worth line in plain words (the rate in the README). Both pages' "More on this" are links() rows. The reviewer's sign-up date as headline was not taken (the cost a month is what every household can repeat); Pensions' "is in your plan" headline and folded form are the owner's (logged), so not taken.
Changed: modules/retirement/medicare/compute.js (eachMonthly, an addition), view.js (headline, lede, ledeEmpty, nextStep, NEEDS_LEAD, needsFirst, links), README; modules/retirement/pensions/view.js (incomeLede, the help line, the worth line, links), README, module.test.mjs (S11); tests/uv-v5-medicare-pensions.test.mjs; pins updated in place in tests/wording-left.test.mjs and tests/ul-l1-pensions.test.mjs; tests/first-view.known.json lowered for these two pages.
Rule: a page about a cost opens on the person's own figure from compute, with the general lesson behind "How this is worked out" word for word, never deleted; a step that takes two taps is said one tap at a time, the second where it is tapped; a rate a layperson cannot use goes to the README, the screen says what the figure means.

## 2026-11-26  Social Security answers every household, best ages in sight (j3-10, j3-11, p8-ss-first-view)
Finding: the couple came to ask when each should start, and the answer was the last row of the page, under a to-the-dollar headline ("$58,656 a year"). The list of ages marked the plan's default "(chosen)" though nobody had chosen it, and it left out a saved 65. The retired couple, where Ruth is already paid, opened on "Social Security" and instructions for typing a statement.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a plain card right under the hero, "Best ages to start: Ana at 62, Bo at 70: about $73,000 more over your lives." in When to start Social Security's own words, with an outlined "When to start Social Security ›", marked as worth money; that row leaves "More on this", which now asks "Will the money last?" and "Is there a pension too?". The headline is rounded as the projection shows money ("About $58,700 a year"). A household paid only through Income opens on "Ruth gets $2,100 a month from Social Security" / "Sam's is not set yet: ..." with a filled "Add Sam's Social Security" that opens Sam's part at the amount box and saves nothing. The ages are marked "(in your plan)" or "(our guess)", and a saved 65 or 66 gets a row. The headline stays the yearly figure (design log: Social Security opens on its answer and one line).
Also: while the list of claiming ages is in sight, the hint under "Claim at age" is the short "62 is the earliest, 70 the latest" (the list says the rest), and the hero's "Add ..." button leaves once its part is open, so the part's own Save is the one filled button.
Changed: modules/retirement/social-security/view.js, compute.js (claimAgeGuessed, ladderOf added), README, module.test.mjs, modules/retirement/claiming/module.test.mjs (the one test that pinned the old row), tests/uv-v4-ss-answer.test.mjs, tests/first-view.known.json.
Rule: The answer a person came for sits in the first card after the hero, never only in "More on this". A mark on a default says it is our guess.

## 2026-11-26  Withdrawal order: the real rates have an Undo, the notes link their page, a way on (j3-25, j3-26, j46, j94)
Finding: the one filled button "Work out tax at the real rates" changed every retirement page in one tap and its way back was words only ("to go back, pick the flat rate under Retirement settings on Will the money last?"), with no Undo, unlike every other choice on the page; after it, with yours the best, the answer drew no button at all; the first card said 54 words for the family (51 renter, 47 retired couple); the projection's notes named pages in brackets ("(What you save for retirement)", "(Social Security page)"); the page had no "More on this".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the tap builds the same green line every choice here has, with "Put it back" (ui.undoable: the tax setting only); on the real rates with no "Use ..." the answer ends with a filled "Will the money last? ›"; "Working tax out at the real rates changes the figures on every retirement page." moves into the shut "What this assumes" as its first fact (the tap's green line still says it); the notes lose their bracketed names and end with an outlined link; "More on this" with two rows, kept within 180 first-view words by shortening the fifth order's row note (the full one is under "How this is worked out"). Not taken: the reviewer's "$5,600 -> $5,800 a month" before the tap (a second copy of Will the money last?'s bad-run figure); the headline and the button's place (the owner's, logged).
Changed: green line "Your plan now works out tax at the real rates, so the order counts. Every retirement page's figures change with it." with "Put it back", then "Back to the flat tax rate, as before."; first card family 40, renter 37, retired couple 33 words; "What this assumes" on every flat-rate plan (with the two standing facts when the plan has no note of its own); "You have not entered any retirement saving, so the plan adds nothing to savings before you retire." with "Add what you save ›", "No Social Security estimate yet: the plan assumes none." with "Add Social Security ›"; "When must I start taking money out?" (Required withdrawals) and "Would moving money to a Roth help?" (Roth conversions); the share's row note "Each account pays its share, so pre-tax, taxable and Roth money go down together."
Rule: a tap that changes other pages' figures has its Undo in its green line like any other choice; a page's every state keeps one filled button, the next step when nothing is left to choose; a note never names a page in brackets: it ends with that page's link.

## 2026-11-26  Roth conversions: the answer as the heading, the moves said whole, one figure for one total (j3-21, j3-22, p8-roth-headline, j3-26, j59, j94)
Finding: the answer named two years and two amounts ("about $72,500 to a Roth in 2055, then about $40,200 in 2062") while the row below said "Moves about $349,294 in all", six times more, and nothing said every year between was a move; the heading was the page's own name; $183,600 in the answer against "Moves about $183,555 in all"; the small case was 46 words under its heading; the notes showed "(What you save for retirement)" and "(Social Security page)" where a link belongs; no "More on this".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the heading is the answer by verdict ("Moving money to a Roth could leave you about $18,300 better off", best against none from compute.js to $100; "makes little difference for you"; "would not leave you more"; "The money runs out in 2051 either way"; "Nothing to move to a Roth"; "You can still move money to a Roth"; "No years left to move money to a Roth"); under it the moves whole ("Move about $183,600 to a Roth in 2026." / "about $349,300 to a Roth from 2055 to 2062, about $35,500 to $72,500 a year") then the logged uh-h1 sentence unchanged; each row's total to $100. Not taken: "Yes:" in the heading, the gain to $1,000, a single "Use this" and radio rows, a filled button in the small case (the owner's to decide).
Changed: modules/retirement/roth-conversions/view.js (movesSaid, headlineOf, noteLink exported; the small case says the rate without "(a little more in some years)", kept in What this assumes); Medicare's "also charges extra" sentence opens "How this is worked out" and the line left in sight reads "Converting at the 22% rate in 2026 would raise your Medicare premiums."; the three projection notes lose their bracketed page name and end with "Add what you save ›" or "Add Social Security ›"; "More on this" asks "What is my tax in later years?" (Tax, year by year) and "When must I start taking money out?" (Required withdrawals). compute.js and ceiling.js unchanged.
Rule: a sentence that says moves to a Roth says them whole (one year, a steady amount a year with its span, or the total with its span), never two years alone, and every total it says is the same figure, at the same rounding, as the row it stands over; a page name in brackets inside a sentence becomes an outlined button after it.

## 2026-11-26  Order of returns and Chance the money lasts: the low point, the plan tested, one next step (p8-seq-contradiction, j3-15)
Finding: on Order of returns the invented retired couple read "For you, the bad years first do not lower where you end up: about $980,000, against about $899,000 in the order they really came", which a layperson takes as "bad years help" (the same run falls to $297,011 at its lowest, against $532,442); the general lesson filled the first card (51 words for the couple, 50 for the family); Chance the money lasts never said which plan it tested (who stops at what age, what spending); neither page had a filled button or "More on this" (S17, S18, S19).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the uf-f3 case split and title stay; notWorse compares the low points (compute's own lowestReal) when the bad years first fall lower on the way, else gives the range of the three endings; the general lesson moves, said as general, to the first line of "How this is worked out"; a cash buffer is offered only where the household's own runs rank the bad years first lowest (orderSays().hurt), chosen by the field, never by the words. Chance the money lasts says the plan it tested with Will the money last?'s own figures (stopWho of the projection's people, monthShown of the same spending), and its filled button leads to Will the money last?, where stop ages are tried without saving. Not taken: a new headline, a "Try stopping at 62" chip row on this page (the chips live on Will the money last?), new math.
Changed: Order of returns' first sentence for the couple: "Your savings last in every order of the years. With the bad years first they fall to about $297,000 at their lowest, against about $532,000 in the order they really came, then recover." (33 words; the family 35); a filled "Plan a cash buffer ›" (family) or "Will the money last? ›" (others) under it; "More on this" with Bucket strategy, If history repeated, Will the money last? less the button's own. Chance the money lasts: "Your plan as it is: Ana stops at 65 and Bo at 62, and about $7,000 a month of spending." under the tile ("(our guess)" muted for an age not typed; nobody working "Your plan as it is: about $2,780 a month of spending."), a filled "Try another age to stop ›" (nobody working: "What would change the chance? ›" to What matters most) after the Social Security row, and "More on this" with If history repeated and the row the button does not lead to.
Rule: a sentence that compares the order of returns never sets "not lower" beside the ending that flatters the bad years; where the bad years first end higher, it compares how low the savings fall. A page that gives a chance for a plan says which plan: who stops at what age and the monthly spending, the same figures Will the money last? shows. Advice to build a cash buffer is shown only where the household's own runs rank the bad years first lowest.

## 2026-11-26  Expenses: the answer first, what goes out and what is left over (p2-expenses-no-answer-first-view, p2-leftover-words, j1-month, j61)
Finding: with a plan, Expenses opened on two tiles ("$5,826 Going out each month", "$3,884 Left over" with an unexplained "›") and the open part "See or change each bill", which held two more tiles before the first bill; no sentence answered, the first-view check found a hero of "$5,826" with 0 words, the family and the renter with debts had no filled button (S18), and "How this is worked out" said "next year", which read like "coming next year".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one answer card in the kit's .card.accent.hero: "$5,826 goes out each month." over one sentence in the old left-over tile's own cases and words ("After tax, spending and saving, $3,884 a month is left over.", "... and $50 extra on debts, $3 a month ...", short, lean month, from savings, our guesses, "Is something missing?", before tax, no income) with Next best action's spare.monthly as the one left-over figure (heroWords, words only); one filled link ("Choose where it goes ›", "Set spending limits ›", "See how it is worked out ›", "Add what comes in ›", by state: heroAction), and none while the guesses card, a bank-file card or a paid-off debt's Stop already has the page's filled button (worked out before the card is drawn); "More on this" at the foot ("How is what is left over worked out?", left out while the link goes there, and "Which bills come back every month?"); "year and next year" as the explanation's status. Not taken from the reviewer's fix: the must-pay and could-be-cut figures in the sentence (they stay in the two tiles inside the list, F-024, and would add figures) and renaming "See or change each bill" (the path's step and five pages name it).
Changed: modules/cashflow/expenses/view.js (heroWords, heroAction: additions; the two top tiles replaced), README.md, module.test.mjs (two lean-month pins in place); modules/overview/guesses/module.test.mjs (C7 fix UX 2 pin in place); tests/uc-c2-your-month.test.mjs (item 10 pin); new tests/uw-w6-expenses-answer.test.mjs; tests/first-view.known.json (cashflow/expenses: S18 gone, figures 24 to 23).
Rule: a page whose answer is a figure says it in a headline sentence with the next figure in one sentence of the words other pages use for it; a tile that only repeats the answer goes; the hero's filled button is decided after every card below that has its own, so the first view has exactly one.

## 2026-11-26  Paycheck and Income: one take-home, said the same way (p2-take-home-four-numbers)
Finding: for the invented family Income said "About $11,398 reaches your bank." and Paycheck "About $10,799 lands in your account each month."; both right, counting different things (Bo's $600 of photography is not job pay), and neither page said so; a freelancer and the retired couple were told to add "Pay from a job"; Income had no filled step and its empty intro said "monthly footing" and a menu path as a sentence (S17, S18, S19).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Paycheck keeps its own figure and says what it counts ("About $10,799 a month lands in your account from your paychecks.") with Income's figure on one line under the earners' lines ("With business income before tax, $11,398 a month reaches your bank, as on Income.", no amount for the other income); one filled "Check the tax from my pay ›" under the amber two-jobs line, which loses its own button, and the same question leaves "More on this"; three plain no-paycheck heads (business income only, income but no job, nothing yet) each with one filled step; Income gets one filled step by state (set aside tax for a freelancer, add what goes out, see what is left) and plain empty words with the people as a link.
Changed: modules/cashflow/paycheck/compute.js (bankOf: a new export only), view.js, README.md, module.test.mjs; modules/cashflow/income/view.js, README.md; tests/uw-w5-take-home.test.mjs (new); tests/ue-e2-month.test.mjs and tests/ue-e2-fix-paycheck.test.mjs (the headline and button pins); tests/first-view.known.json (Paycheck S17, S18, S19 and hero gone, figures 21 to 20; Income S18, S19 and hero gone).
Rule: when two pages say a take-home that counts different things, the one that leaves something out says what it counts and gives the other's figure in the other's words, from one compute; a page with nothing to show says why in the person's own case, never "add X" when X is not what they have.

## 2026-11-26  Side income opens on the tax to set aside; Small business has one way on and names its pages (p5-side-income-first-view, p5-side-vs-business, p5-business-retirement-words)
Finding: for the invented family Side income opened on "Side income", an instruction, two chips and an empty box, with the answer it already had (the tax to set aside) 1,370 px down; its not-ready card was 60 words (S19) and its foot two hand-drawn buttons (S17). Small business had no filled button for the family (S18), four "More on this" rows without their page names (S17) and "too late now" on the SIMPLE IRA. The two pages differ on the same $600 a month ($2,225 against $2,255 a year; $242 for the round 8 freelancer) for a reason not yet settled.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with one side income, nothing typed and no answer, Side income's hero is its own d.setAside ("Set aside about $185 a month for tax from your $600" / "That is about 31% of each payment, $2,225 a year. Say below how it comes in to see what to count on each month."), the tax card's year sentence moved there, the chips and "A usual month" box open below as logged; the not-ready card "This page works out what your plan can count on each month, and the tax to set aside." over "First add it on Income ..." (31 words); "More on this" through links() with "How big a cushion do I need?" (Emergency fund) and "What does the business keep after tax?" (Small business); one sentence in "Forms and records" that the Small business page works the same tax in more detail, so its figure can differ a little. Small business: a filled "See when to pay the tax ›" in the hero when "Use this profit on Income" is not offered, the Estimated payments row then left out of "More on this", each row named (Self-employment, Retirement contributions, Side income); "too late for 2026"; who puts the money in each plan under "How this is worked out". Not taken: one page quoting the other's figure (unconfirmed), the chips and box in a shut row, a greyed "Use it" button, renaming the page.
Changed: modules/career/side-income/view.js, README.md, module.test.mjs (the year sentence is found in the hero); modules/career/business/view.js, README.md, module.test.mjs ("too late for 2026"); tests/uh-h4-side-income.test.mjs (the family's hero words); tests/uw-w4-side-business.test.mjs; tests/first-view.known.json (career/business entry gone: S17 and S18 at 0; career/side-income keeps only its plan words, S17, S19 and hero gone). compute.js untouched in both folders.
Rule: a page that already works out an answer from what the plan holds says it in the headline before asking for more; two pages that work the same figure differently each say what theirs counts until one shared figure exists, and neither quotes the other's.

## 2026-11-26  Crypto: a blank cost stays unknown, the worth on top, a shorter first form (p6-crypto-no-cost, p6-crypto-empty-first-view)
Finding: a coin added with "What you paid for them, in all" left blank was saved at today's worth, so 0.5 BTC at $60,000 read "+$0 on $30,000 paid" and "No tax: nothing has gained or lost."; the empty page's first card was 55 words and its form six boxes.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: save a blank as blank (costBasis null); compute() unchanged, its tax block lifted into taxOf; a new costGaps gives the cost, gain and tax without the coins that have no cost; a headline "Your crypto is worth $X" with the share in its sentence, one "Gained so far" tile, "Type what you paid for BTC to see the tax if you sold.", a "Save what I paid" box in the coin's row; a 23-word empty lede, the fund sentence inside "Add a coin", "Its symbol, if another" shown only for "Another coin"; More on this says "Holdings".
Changed: modules/investments/crypto/compute.js (costGaps, taxOf: additions only), view.js, README.md, module.test.mjs (two pinned phrases, the two page digests chained through tests/uw-w3-crypto-words-back.mjs); tests/uw-w3-crypto-blank-cost.test.mjs; tests/first-view.known.json (investments/crypto entry gone: within budget).
Rule: a figure a person left blank is not known: never saved as another figure, never counted as $0; the page says it is not typed and asks for it where it is missing.

## 2026-11-26  Holdings: each holding it cannot count is named, with the button that fixes it; the add button in the hero (p6-unpriced-holding, p6-unknown-class-hidden, p6-holdings-first-view)
Finding: a holding typed with 10 shares and nothing else made Holdings read "$0 invested", "0% In stocks", "$0 in 1 holding" and "1 holding has no price, so its cost stands in for its value" with no cost typed; nothing led to the box that fixes it. A holding of unknown kind was "1 holding has no asset class yet", unnamed, while "In stocks" said "of what is classified" and left $90,000 out silently. The lede gave a builder's reason ("Allocation, Fees, Dividends and the tax pages all read this list."), the add button sat about 1,100 px down, and the empty first card was 45 words.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a holding with no price and nothing paid is "not counted": with only such holdings the headline is "VTI has no price yet" over "Type the price of one share (it is on your statement) so it counts." and no tiles; otherwise the lede names it ("9 funds and stocks in 4 accounts; VXUS has no price yet, so it is not counted."); one notice per problem, naming the holdings, each with one outlined button that opens the right box ("Add VTI's price" puts the cursor in Price a share; "Pick a kind for ACME" opens its form); "ACME ($90,000) has no kind yet (stocks, bonds and so on), so Allocation, Rebalance and Stocks by age leave it out."; the In stocks tile's sub says "not counting ACME" or "of all your holdings"; the account line and the Net worth gap notice say "no price yet" in place of $0; the form refuses a holding with both price and cost blank at the price box; the lede loses the builder's reason, the hero carries an outlined "+ Add a holding" (the foot button stays), the empty lede is 19 words. Not taken: a hero add button in the only-unpriced state (its one action is "Add VTI's price").
Changed: modules/investments/holdings/view.js, README.md; tests/uw-w2-holdings-named.test.mjs (new); tests/um-m4-holdings.test.mjs (the lede and the tile's third sub, on purpose); tests/first-view.known.json (investments/holdings: S19 and hero gone, so its entry went). compute.js and first.js untouched.
Rule: a holding whose worth is not known is named and not counted, never shown as $0, and the notice that says so carries the button that opens the box to fix it; a share of a total says in its own sub line which holdings it leaves out.

## 2026-11-26  Allocation, Rebalance and Stocks by age: one story for the trades and for a holding with no kind (p6-rebalance-contradict, p6-unknown-class-hidden)
Finding: on the investments fixture Allocation called International stocks "on track ... close enough" while Rebalance, the next tap, listed "Sell VTIAX $40,100" with no word on why; Allocation's "How this is worked out" said "The Rebalance page uses the same rule." (true only for when a rebalance is due); ACME ($90,000, no kind) was left out of every share on Allocation, Rebalance and Stocks by age with no page naming it; none of the three had "More on this" (S17), and Rebalance's no-holdings hero ran 44 to 47 words (S19).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep Rebalance's full rebalance (the standard way: the sells pay for the buys; trading only the marked kinds would leave $40,100 of buys unpaid) and say it in both views: Allocation's close-enough row adds "but a full rebalance sells about $40,100" only while a rebalance is due (the pill stays "on track"), Rebalance's trade of an unmarked kind adds "close enough on its own; sold so the buys can be paid for" (or "topped up with the rest"), and both "How this is worked out" parts end "When any kind is marked, Rebalance brings every kind back to what you aim for, so it also trims or tops up a kind that is close enough."; one sentence for a holding with no kind, the same on the three pages, "ACME ($90,000) has no kind yet (stocks, bonds and so on), so it is left out of these figures.", in the quiet info box with an outlined "Pick a kind for ACME ›" to its Holdings form, as Asset location says it; two "More on this" rows on each page; Rebalance's no-holdings sentence shortened to "The trades that bring your mix back to its target: sell where it costs no tax, buy with the cash that frees up.", its dropped sentence opening "How this is worked out".
Changed: modules/investments/allocation/words.js (rowSub's optional { due }, FULL_REBALANCE, ruleWordsFull, unsortedWords, unsortedLink: additions only), allocation/view.js, rebalance/view.js, glide-path/view.js, their README.md and module.test.mjs; tests/uf-f3-round2.test.mjs (the Rebalance notice's words); tests/uw-w1-invest-one-story.test.mjs; tests/first-view.known.json (Allocation and Stocks by age: S17 gone; Rebalance: S17, S19 and hero gone). No compute.js changed.
Rule: when two pages read the same figures differently (a rule that marks against a full rebalance), each page says in a few words what the other does with the row the person is looking at; a holding left out of a figure is named where the figure is, with a way to fix it.

## 2026-11-26  Bracket explorer: the reason beside the cents, the ladder first, the slices one tap away (p9-bracket-23, p9-bracket-longpage, p9-cg-whatif-layout)
Finding: "You are in the 22% bracket" sat beside "The next dollar costs about 23 cents" with the reason only inside "3 more numbers"; the what-if came before the ladder and repeated it as four "The next $X at Y%" slices; its box showed a raw "10000"; a page with income had no filled button (S18) and no "More on this" (S17).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the reason in brackets right after "in federal tax", in the Next dollar tile's own cases and only when the cents and the bracket round to different whole percents (nextLine's new { why } option, the old sentence kept byte for byte without it); "See my tax for the year ›" as the one filled step, the chips still a tint; "The 2026 brackets" right after the tiles and the what-if after it; the slices as one part, "N more rates above yours", built once so a chip tap never shuts it; the kit's money box with commas; two "More on this" rows, Withholding check and Capital gains; "moving money into a Roth account" for "a Roth conversion".
Changed: modules/taxes/brackets/compute.js (nextLine's option, whyWords: additions only), view.js, README.md, module.test.mjs (two parts); tests/un-n1-tax-pages.test.mjs (the page's sentence carries its reason); tests/first-view.known.json (taxes/brackets: S17 and S18 gone, figures 56 to 45).
Rule: when an answer's figure differs from the rate a person sees beside it, the reason goes in the same sentence in a few plain words, not only in a fold; a list that repeats a table on the same page folds behind "N more ..." under the table it repeats.

## 2026-11-26  Tax, year by year: one sentence with the start ages, no tile that repeats it, one filled step (p9-proj-dup)
Finding: the hero's sentence ran to 45 words (42 to 76 across households, S19) with the filing status, the biggest year's cause and the share of Social Security taxed; a tile repeated the headline's total and another its yearly average; "About $0 of federal tax" said a zero in figures; no filled button (S18); two rows of "More on this" did not name their pages (S17).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headWords ("No federal tax over retirement" under half a dollar); one sentence "31 years from 2055 (ages 65 and 67), in today's dollars: about $5,634 a year; the most is $6,916 in 2079." with what is not counted kept in sight; the filing status, the biggest year's cause, the years owing nothing and the share of Social Security taxed first in How this is worked out; the federal total and "A year" tiles dropped, the state's tile and "Years by bracket" kept; the filled step "See if a Roth move lowers it ›" (a question) with tax and savings, else "Open Will the money last? ›", whose row leaves "More on this"; the flat note keeps its outlined "Open Withdrawal order". Not taken from the reviewer: the bracket tile reshaped (the design log chose "Years by bracket"), the flat note folded (a notice is never folded), Year by year folded (rest() already shows six years), the flat note hidden at $0 (an owner item).
Changed: modules/taxes/projection/compute.js (headWords: addition only), view.js (hero, tiles, howBody's first paragraph, links), README.md, module.test.mjs (the one-year sentence, the tiles, the rows); tests/first-view.known.json (taxes/projection: S17, S18, S19 and hero all gone, so its entry went).
Rule: a figure in the headline or its sentence is never repeated by a tile beside it; a total of zero is a headline in words.

## 2026-11-26  HSA and FSA opens on your own saving, HSA and FSA spelled out; Capital gains in plain rates with a money box and a way on (p9-hsa-title, p9-cg-question, p9-cg-whatif-layout, j67 item 4, j76 items 2 and 5)
Finding: HSA and FSA opened with "An HSA can cut your tax three ways" over the form for every household, said HSA before spelling it out and named the FSA boxes "FSA election this year"; on Medicare its first view had no filled button and no mark; its "More on this" rows named no page. Capital gains said "at 0% tax" without saying what that means, its Cost help repeated its label, the what-if amount showed a raw "10000" with the tiles touching the select, and the page had no way on.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a new HSA case "startSaves" whose headline is the compute's own saving for filling the room ("A health savings account (HSA) could save you about $1,365 of tax this year", conditional words kept), only for a household with pay on file (roomSaving counts the money as coming from pay); the lesson stays for the empty plan with HSA spelled out and "Type what goes in below." dropped; the FSA boxes spelled out; the Medicare hero marked does-not-apply; the HSA rows name their pages. Capital gains says "on things held over a year and pay no tax on it" / "fills the tax-free room" / "would still be tax-free" with the same figure in the same place, the Cost help reads "fees included; the broker's statement calls it "cost basis".", the what-if amount is the kit's money box ("$10,000", chips write "25,000"), the answer stands 12px under the boxes, and "More on this" ends the page with Tax lots and harvesting and Federal estimate. Not taken: renaming "The figures", retitling either page, the capital-gains headline as an answer, folding the sale form (owner items or the vocabulary's).
Changed: modules/taxes/hsa-fsa/view.js (answerFor: startSaves and start; FSA labels; hero dataset noFilled on Medicare; links says), modules/taxes/capital-gains/view.js (three ledes, Cost help, moneyBox with chips' dataset.amount, answer margin, links), both READMEs, tests/uu-u5-hsa-gains.test.mjs, pinned words in modules/taxes/hsa-fsa/module.test.mjs, tests/uo-o2-hsa-first.test.mjs, tests/uc-c3-empty-pages.test.mjs and tests/wording.test.mjs; tests/first-view.known.json S17 and S18 for both pages removed (went to 0). compute.js untouched in both folders.
Rule: a page that can work out what a step would save a household says that figure in its headline (with "could" and the condition), and keeps the lesson only for a plan with nothing to work it on; a short name (HSA, FSA) is spelled out where the page first says it; a tax rate on screen is said by what it does ("pay no tax on it"), not as "0%"; a money amount a person types or a chip sets shows as money with commas.

## 2026-11-26  Budget from the monthly check-in: the check-in's month, one heading, a blank kind of spending (j7-budget-compare, j7-month-mismatch, p2-budget-empty-heading, p2-empty-intros-jargon)
Finding: the check-in's "Compare spending with your budget" and Where the money goes' "Am I inside my budget this month?" landed on a page headed by its bare name "Budget" over a 52-word paragraph that never said what an envelope is, set up for December while the check-in was November; the Category box started on "Car, gas, transit".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the month comes from ?month=, else from the check-in's review=, and an older month is added to the Month box; every state with no other answer is headed "Give each kind of spending a limit."; the empty page says what an envelope is in 27 words over two outlined links (Type what you spend, Import a bank file), the open form's Add envelope the one filled button; with the Expenses page typed and a bank file of no whole month the start from Expenses leads as with no file, the file's reason in "What becomes your budget", no "Spent so far" line; a new envelope starts on "Pick a kind of spending"; More on this names each page (Where the money goes on the month shown, Irregular expenses, Budget (50/30/20)).
Changed: modules/cashflow/budget/view.js, README.md, module.test.mjs (pins), tests/ue-e2-fix-budget-start.test.mjs (pin), tests/uu-u3-budget-arrival.test.mjs, tests/first-view.known.json (Budget's entry gone: no check fires).
Rule: a page reached from the check-in opens on the check-in's month (review=YYYY-MM counts as the month); a page never heads itself with its bare name; a new record's kind starts blank and says "Pick ... first." at the box.

## 2026-11-26  Quick answers: the questions before the calculator, the age on the retirement answer (p1-quick-pick-order, p1-hero-buttons-width, j3-01)
Finding: Quick answers said "Pick a question" and then opened the "Will my savings last?" calculator before any list, so the other questions started below it (2,006 px on the empty plan); its "See the answer" was narrow beside the full-width filled buttons of the pages around it; and its retirement answer said "The money lasts" with no age, where the Dashboard says "The money lasts if you stop at 65 and Bo at 62".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with no saved answer, the intro (and the plan's own answers), then "Other quick questions", then the calculator, still open (its "See the answer" is the page's one filled button), then the questions that need numbers first; a saved answer still comes back first. Empty lede "Pick a question below: nothing to set up first."; with answers "Your plan already answers these; for any other, pick a question below." The retirement row reads the Dashboard's withRetireAge and retireAgeWords (on track: the Dashboard's sentence word for word; tight or short: "If you stop at 65: runs out in 2051"; not known or nobody still working: as it was). "See the answer" is full width below 520 px, scoped in the page. Not taken: opening the calculator in place from a row (no filled button on the first view, S18); a shared class in core/ui/base.css (global CSS).
Changed: modules/overview/quick/view.js (order, lede, retireHeadline, scoped button width), its README and module.test.mjs (old order and lede), tests/uu-u2-quick.test.mjs, tests/first-view.known.json (overview/quick empty words 340 to 330). compute.js unchanged.
Rule: a page that says "pick a question" shows its questions before any calculator unless the person already has an answer there; every retirement verdict names the stopping age it assumes, in the Dashboard's words.

## 2026-11-26  Dashboard: the same verdict as the pages it points to (j1-dashdot, j1-retire, p1-dash-action-mismatch, j7-dash-name)
Finding: the Dashboard is the page a person comes back to, and on it the emergency fund that waits on purpose behind costly debt had an amber dot while Your plan, Get started's done screen and Emergency fund call it calm ("enough for now"); a 24-year-old with an empty 401(k) read "Add your retirement savings to see / Not known yet" while Will the money last? answers "$100 a month from now would be about $94,600 at 65"; half-way through the questions, under "What you spend is missing.", a monthly check-in offered to look back at spending that was never typed; a couple was greeted by one name; and a retired couple with estimated tax past due read "You're in good shape." beside a warning on Needs attention.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one colour rule (amber only when something needs doing; the cushion that waits is grey); Will the money last?'s own sentence and figure for "nothing saved yet" (its startSaving at its first amount, $100 a month, with "Try it ›"), while a plan that has not told us its savings keeps "Add your retirement savings to see"; no check-in row in the one-decision state; "Hi Ana and Bo." for two named adults; a calm sentence beside a bad or warn alert becomes "One thing needs a look ›" ("N things need a look ›"), a link to Needs attention. The brief's longer sentence ("You're in good shape, but one thing needs a look first.") would have made the page's first view longer than tests/first-view.known.json allows, so it is five words.
Changed: modules/overview/dashboard/compute.js (additions: startLine, START_MONTHLY, headWithAttention, greeting; retireRow and compute() unchanged), view.js (the cushion dot, the retirement row's words after retireRow, the check-in row hidden in the decide state, the greeting, the head line; Needs attention worked out once before the card), README.md, module.test.mjs, tests/uu-u1-dashboard-agree.test.mjs, tests/first-view.known.json (the Dashboard's words entry lowered: 149, under its kind's budget).
Rule: a row on the Dashboard takes the colour and the words of the page it opens; amber means something to do now, grey means nothing to do now or not known yet; a calm sentence is never shown above a warning; a household is greeted by its adults' names, never a dependent's.

## 2026-11-26  Estimated payments and the Federal estimate say one figure for April (p9-est-vs-owe, j8-fed-figures, p9-fed-amt, p9-est-notices)
Finding: three pages gave three amounts still to pay for the same year: for the invented family the Federal estimate said "You would owe about $5,253 in April", Withholding check "Still to pay in April $5,253" and Estimated payments "About $3,781 more tax to cover this year" (the freelancer: $11,898 against "$10,309 in all for 2026"); the Federal estimate's second tax check compared $4,351 with "the $16,865 worked out the usual way" under a headline of $14,723; the notice said "below" of a shut row; Estimated payments had no way on and renterDebt's answer no filled button, and the Federal estimate's about-right button was outlined and its More on this rows named no page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: both figures stay, each said for what it counts: the penalty-safe amount beside "to stay clear of the penalty", and one sentence more that says what can wait until filing, with the April figure from the one shared function (withholding taxAnswer().balance); compute.js unchanged. Not taken: a new shared rounding helper, folding the two notices, spelled-out dates.
Changed: Estimated payments' lede ("... Or pay $2,836 now and $945 by 1/15/2027. $1,472 more can wait until filing: $5,253 in all."; behind "... The other $1,589 is due when you file: $11,898 in all."; due "... $3,781 is left to pay by the due dates, and $1,472 more when you file."), its "At filing time" tile and "How this is worked out" read the April figure; the notice says "under Last year's return"; the where-to-pay line moved into "What you paid"; "More on this" with "Is enough withheld?" (Withholding check) and "What's owed in April?" (Federal estimate); "No estimated payments needed" with pay has a filled "Check your paychecks ›"; both question heroes are marked data-no-filled="asking"; the Federal estimate's second-check sentence says "worked out the usual way, before credits", its about-right "Check your paychecks" is filled, and its More on this rows name their pages.
Rule: a page that says an amount left to pay for the year uses the Federal estimate's April figure (taxAnswer().balance); a smaller amount (the penalty-safe one) is always said with what it is for, and the rest is said as what can wait until filing; a figure compared with the headline says whether it is before or after credits.

## 2026-11-26  Withholding check: never more than half a paycheck, the question first (p9-wh-headline)
Finding: p9-wh-headline (4), p9-wh-hidden-input (4), p9-wh-wrong-audience (3) and the Withholding part of p9-est-vs-owe: the invented family was told to ask for $5,254 more on its one paycheck left (take-home about $2,888); the retired couple and a freelancer got paycheck words and a filled button to a page that asks them a question; the page's only box sat in a shut row the text called "below".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: over half of the paycheck's take-home (compute CATCH_UP_SHARE 0.5, paycheckShare) the headline is the April bill in the Federal estimate's words ("You would owe about $5,253 in April (our estimate)"), the lines say what it would take from each paycheck left and move the extra to January, with a quiet link to Estimated payments beside them; "Get a new W-4 form" stays filled and the fits case keeps "Ask Ana's work to take out $X more per paycheck" (X rounded up, as Step 4(c) says it). Where Estimated payments asks (asksFirst), the page asks the same question with the same chips and Undo and no filled button; after "No, none" or for self-employment income the headline says who pays and "About $X ... is still to pay"; "Federal tax withheld so far this year" moved into What a paycheck withholds, which opens on its own when it is the page's task; More on this rows name their pages; the first card's worked-out line is one sentence. "Print what to write" follows the headline: in that case its Step 4(c) line is January's figure, with what clearing this year's bill would take said as the reason.
Changed: modules/taxes/withholding/view.js, compute.js (CATCH_UP_SHARE, paycheckShare, the paycheck note's last words), README.md; tests/ut-t7-withholding-answer.test.mjs; pinned words in tests/ug-g2-withholding-hero.test.mjs, tests/guess-estimates.test.mjs, modules/taxes/withholding/module.test.mjs.
Rule: a catch-up the page asks for never takes more than half of one paycheck's take-home; past that it says the April bill, the January change and the way to Estimated payments, and the printed sheet asks for the same figure as the headline. A tax page asks the one question (asksFirst) before it speaks of paychecks to someone who may have none.

## 2026-11-26  Where the money goes: the check-in's month, the fuller month, "of spending" (j7-month-mismatch, j7-spending-percent, p2-redesign-spending-income-statement)
Finding: from the November check-in the page opened on "Sep 2026 (to the 2nd)" without a word, "67% of the month" was a share of spending, a 2-day month was offered as the answer, and with nothing typed the page named itself instead of saying what to do first.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep compute's default month (the check-in and the Annual review pack read it) and say on the month card "Nothing dated in November is in your bank files yet, so this shows September."; under a finished month with fewer than 7 days, "Only 2 days of September are in your file; August has 20." with an outlined "See August" that picks the month as the select does; rows read "% of spending"; "More on this" names Budget and Bills and regular payments, Budget opened on the same month (month, from, review); nothing typed reads "Add what you spend to see where it goes." over one sentence, "Type what you spend" filled.
Changed: modules/cashflow/spending/view.js (fullerMonth, the arrival reads ?review= too, planWords' empty words, rowChange's words), README, tests/ut-t6-spending-month.test.mjs, pins in tests/ue-e2-month.test.mjs, tests/ue-e2-fix-empty.test.mjs and modules/transactions/categories/module.test.mjs.
Rule: a page opened for a month it cannot show says which month it shows instead; a month the files hold under a week of, already over, offers the fuller month in one outlined tap and never moves by itself; the month in progress never does.

## 2026-11-26  Income statement: no figure for a side with nothing typed, one sentence, the split one tap away (p2-income-statement-confident-zero)
Finding: with income typed and nothing on Expenses, Income statement with no bank file said "$6,500 a month comes in before tax and $0 goes out" (a $0 nobody typed, stated as fact); with a full plan the sentence under the headline held five figures and 45 words.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the reviewer's fix with the campaign's shape: a side with nothing typed is asked for ("Add what you spend to see what you keep." with a filled "Type what you spend"; the mirror for income; "Add what comes in and what you spend to see what you keep." on a blank plan); with both typed the headline stays keepWords ("Your plan keeps about $3,884 a month."), one sentence follows ("That is $14,250 a month before tax, less tax, spending and saving, from the Income and Expenses pages.") and the split is the shut part "The figures" ("$3,884 left over"). Not taken: the bank file as the filled way (owner, 2026-11-30).
Changed: modules/cashflow/income-statement/view.js (the no-bank-file branch only; compute.js and the bank-file state untouched), its README and module test, tests/ut-t5-income-statement-states.test.mjs, the pinned lede in tests/ue-e2-fix-empty.test.mjs, the page's first-view entry (S19 3 -> gone).
Rule: a page never states a planned figure for a side with nothing typed; it asks for that side. The left-over figure is Next best action's (the Dashboard's), the same one Budget quotes, pinned together by a test; the lede names at most three parts, then "and more", and the rows carry every figure.

## 2026-11-26  Will the money last? names where each row leads, what health insurance adds, how low a dip goes, and the two yardsticks (j75, j3-28, j3-05, j3-08, j3-09)
Finding: "More on this" rows were questions with no page name under them (S17 counted 8); "Health insurance is counted separately" did not say whether "could pay about $X a month" already took it off; the both-62 try dipped to its lowest and nothing said how low; the left-over row's button read only "Answer" next to "As it is, counted as spent"; Pat's Social Security row said 70 leaves less at 97 while When to start Social Security says 70 pays the most, with nothing naming the two yardsticks.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the menu title under "Could you stop sooner?" (Goal seek), "How likely is it to last?" (Chance the money lasts) and "Compare two plans?" (Scenario compare), and none yet under "What if history repeated?" because the family's first view would be 161 of 160 words; "Health insurance comes on top: ..." after a test proved the bad-run figure is spending before health insurance; "Lowest: about $460,000 in 2031." after the caption, only for a dip (lowPoint); "Say where it goes" and "Right now we count it as spent:" drawn by the view (levers.js unchanged); one muted line under a Social Security row at 70 with less left naming both yardsticks.
Changed: modules/retirement/projection/view.js (deeper rows, chartBox, smallChart's label, leversCard record()), compute.js (healthOnceWords' words, new lowPoint), README, tests (tests/ut-t4-money-lasts-words.test.mjs, module.test.mjs, pins in tests/uc-c1-money-lasts.test.mjs and tests/levers.test.mjs), tests/first-view.known.json S17 8 to 2.
Rule: a "More on this" row names its page under the question unless the word budget forbids it, and then the count says so; a figure's words say whether health insurance is inside it; a dip in the savings line says its lowest year and figure, a line that only falls, only rises or runs out does not; two answers measured by different yardsticks name both.

## 2026-11-26  Will the money last?: the typed spending is a total, "Lee at 62 too", and a wait that names its question (j3-01, j3-02, j3-03, p8-proj-checking, p8-small-targets)
Finding: On the "Spend each month" row the chips are relative ("As today", "+$500", "+$1,000") but "Type my own" took a monthly total with the same label; Pat typed 800 meaning "$800 more", and the page tested living on $800 a month and said the plan works. After tapping 62 for Pat, "Both in the same year" put Lee in Pat's calendar year, so Lee got 60 and the headline read "if Pat stops at 62 and Lee at 60" when Pat wanted both at 62. While the bad-run check ran the headline said "Checking your plan against bad years..." and a try's line "Working out what this try does..." with nothing about which ages; the chip "71" was 43 px wide.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep the chips' words (the design log chose them) and say the box is a total ("Total a month, not the extra"), say the try's distance from now ("Trying: spending $800 a month, $1,750 less than now."), and offer the other reading in one quiet tap ("Meant $800 more? Try $3,350") when the total is under half of today's, testing the figure typed as typed; keep "Both in the same year" / "Different years" as they are and add a quiet "Lee at 62 too" beside them, 16 px apart, only where the toggle would give another age; keep no verdict before it is known (HC-2) and let the wait name the question with its ages ("Checking whether the money lasts if Pat and Lee stop at 65", a try's line "Checking this try against bad years."); the tries' chips at least 44 px wide.
Changed: modules/retirement/projection (compute.js checkingWords, spendTryWords, meantMore; view.js the spending box's label, the Trying line, the "Meant ... more?" button, "Lee at 62 too", the waiting words, the chips' width; README), tests/ut-t3-money-lasts-tries.test.mjs, the waiting-words pins of tests/uc-c1-money-lasts.test.mjs, tests/levers-before.test.mjs and the module's tests.
Rule: A box beside relative chips says whether it takes a total, and a try of a total says its difference from now; an offer of the other reading is a quiet button that only tries, never a change to what was typed. A link that sets two people's ages names the age it sets. A wait says what it checks, with the ages, and never shows a verdict first.

## 2026-11-26  Our guesses and Step-by-step guides: the headline is the answer, one clear next step (p1-guesses-contradict, S18, kit j63 item 7)
Finding: Our guesses for you told the invented family "Every figure in your plan is one you typed." while Your plan tagged the tax as estimated from pay; its headline was its own name, and with nothing to look over it had no filled button (family, renter with debt, retired couple). Step by step's list of guides had no filled button in any household, so a person on it had no clear next step although the path has one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the headline says what is left ("3 to look over", "Looked over on Nov 26. 2 figures are still our guesses.", "All looked over", "Nothing guessed yet", "Nothing to look over"); with nothing guessed, one hero card: "Every figure you were asked for is one you typed." and, when the tax is worked out from pay (plan/words.js taxFromPay, the function Your plan reads), "The tax your paychecks take out is worked out from your pay until you type it." with a filled "Type it on Federal estimate ›" and an outlined "Back to the Dashboard" (filled when there is no tax to type); the guides list carries the path's next step under its lede in the words its own page draws ("Continue your plan: Your month ›", "Set up my plan ›", "See your plan ›"), and its lede loses "one at a time" to keep its word count.
Changed: modules/overview/guesses/view.js (hero, the empty and all-looked-over cards), modules/overview/guide/view.js (nextWay, shared by the list and one guide's header; the list's filled button), tests/first-view.known.json (S18 gone for both pages), tests/ut-t2-guesses-guide.test.mjs.
Rule: A page's headline is its answer, not its name, once there is one. Our guesses never says every figure was typed while anything is worked out for the person: the tax from pay is named as Your plan names it, from the same function. A list of guides offers the path's next step as its one filled button, the same words and address as the path's page and the Dashboard.

## 2026-11-26  Your plan agrees with the rest of the app: one order, dates that say what they count, guesses said truly (j1-order, p1-guesses-contradict, j1-third, p1-plan-long, p1-time-promises)
Finding: Your plan told a young renter with a 22% card to build the emergency fund to 6 months first and pay the card second, while the Dashboard, Emergency fund and What to do with spare money put the card first (a dollar-sign sort lifted the fund); "In short" gave the debt-free date at today's payments without saying so; it said the plan "rests on our guesses" while Our guesses for you listed none; it named the reader ("Ask if Riley's employer ..."); "you owe about $5,253 in April" read as a debt; the page was 2,600 px of open rows; its empty card promised the time in other words than the Dashboard.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep the one order that already exists (What to do with spare money's steps, through Get started's standing().moves) and drop Your plan's own sort; leave Pay off debts' plain date as the headline but say "at what you pay now", and put the better date on the debt move in Pay off debts' own words; name the tax worked out from the pay for what it is; "you" for the person using the app; the Dashboard's sentence as the headline; fold the calm lower groups.
Changed: modules/overview/plan (compute.js moves, debts and tax phrases, taxFromPay in words.js, head.answer, folds in view.js, empty card), modules/overview/setup/compute.js (the match step and Social Security lines for the self person).
Rule: Your plan never reorders two acts: acts in What to do with spare money's order, guides after. A date says what it counts. "Our guesses" only when Our guesses for you has some; the tax worked out from a paycheck is "estimated from your pay". The person using the app is "you"; a partner keeps the name. A lower answer group folds only when nothing in it is amber, red or missing.

## 2026-11-26  More on this: each row a question with its page's name, kept by first-view check S17 (p10-11)
Finding: the log's rule for the foot of an answer page (each row a question, never the page itself) was kept by nothing; measured across the app, 224 rows did not name the page they lead to, one was not a question (Net worth's "Everything on one page, to print"), 55 cards were drawn by hand and 36 answer pages had nowhere to go next.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a first-view check (S17, rule R33 in docs/OPTIONAL.md) that writes down what each page shows today, to go down page by page, in place of one sweep through every page; links() in core/ui/more.js refuses only what is never right (a row that is not a question, a row that leads to its own page), since refusing a row without its page's name would have failed about forty pages at once.
Changed: core/ui/more.js links() (additions only; it throws in a Node test and warns in a browser), qa/first-view-lib.mjs and qa/first-view-node.mjs (S17), tests/first-view.known.json (checks.S17: 288 counts on 76 pages), docs/OPTIONAL.md (R33; vocabulary row 6 keeps the owner's sentence word for word with the builder's after it; section 12's example), and Net worth's four rows: "What do my debts cost?" over Debts, "How long would my cash last?" over Emergency fund, "What could I be worth in ten years?" over Net worth projection, "Can I print it all on one page?" over Balance sheet.
Rule: on an answer page every "More on this" row is a question with the menu name of the page it opens under it, after its answer when the row has one ("22% on the next dollar · Bracket explorer"); a question that is the page's own name needs nothing under it; a row never leads to its own page or to a page that is not in the menu; a card drawn by hand counts once until it is drawn with links().

## 2026-11-26  Every first view has its one filled button, the next step (p10-15)
Finding: nine of sixteen insurance and estate pages, and 65 pages in all, opened in some household with no filled button: the budget capped filled buttons at one but nothing asked for at least one, so a person met a page with no next step drawn as the action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a floor for the existing cap, as a first-view check (S18), with the states the design log already chose to leave without one (a page that does not apply, a question asked first, an answer acted on at the bank, a row of chips that is the action, a list of downloads) marked on the page with data-no-filled and a named reason instead of an exemption list kept in the check.
Changed: qa/first-view-lib.mjs gains NO_FILLED, noFilledReason and oneAction, run on each household's drawing in measurePage; docs/OPTIONAL.md section 13 and docs/CONVENTIONS.md "The shared look" say the rule; tests/first-view.known.json writes down 164 drawings on 65 pages that have none today, to go down page by page.
Rule: every usable page's first view, in every household, shows at least one filled button: its open form's Add or Save, else a link drawn as a button to where the person goes next; a state with none is marked data-no-filled with a reason from NO_FILLED, and a button or marker inside a shut part does not count.

## 2026-11-26  The first card: a headline and about 25 words, kept by first-view check S19 (p9-hero-density-everywhere)
Finding: nothing measured a page's first card; 64 of 167 usable pages said more than 40 words under their headline in some household (worst "How much to take out" 96, "Tax, year by year" 76, "Financial independence" 72), against the owner's "one sentence of about 25 words" (also p6-hero-walls, p10-05, p5-hero-long, p7-hero-longtext, p10-16).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a check, not page changes: qa/first-view-lib.mjs firstCard() reads the first card a person meets and counts the words under its headline before its first button, box, part, list, tile, chips or picture (a notice's words apart); more than 40 fails as S19, and the 56 pages over it today outside claude-a's folders are written down as "hero" (worst count rounded up to ten) to go only down.
Changed: qa/first-view-lib.mjs (firstCard, S19 in measurePage, hero in entryFor and judge), qa/first-view-node.mjs, tests/first-view.kinds.mjs (FIRST_CARD), tests/first-view.known.json (checks.S19 and hero on 56 pages), docs/OPTIONAL.md R4 and section 13, qa/README.md.
Rule: a page's first card is a headline that is the answer and about 25 words, never more than 40, before its first button, tile, list or part; the rest goes into a shut part of core/ui/more.js, never below the button and never deleted.

## 2026-11-26  More on this is a question and a page's name on Gifting and Healthcare before 65; Expected inheritance puts what you might receive under the answer (p10-11, um m5 and m6 left for later)
Finding: Gifting and Healthcare before 65 ended on "More on this" as two bare outlined buttons ("Estate tax", "College"; "Withdrawal order", "Medicare at 65"), and Healthcare's said the hero's own filled button again (Medicare at 65 twice for the retired couple; Withdrawal order twice when years are over the cliff); Gifting drew a From list with nothing to pick on a plan with no people; Healthcare's tile "Coverage until 65 costs" showed the total of all the years under a sentence that gives a year's cost, so the two read as different answers; Expected inheritance put "If it is smaller, or later" between the answer and the list of what you might receive.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "More on this" through links() on both pages: Gifting "Could your estate owe estate tax? / Estate tax" and "What will college cost? / Education (529)", still its last card; Healthcare "Which account should pay first? / Withdrawal order" and "What does Medicare cost from 65? / Medicare and IRMAA", leaving out the row whose address is the hero's filled button. Gifting draws no From box while the plan has no people (a gift saved then has from "", read as from you as before); one adult or a couple see it as before. Healthcare's tile reads "In all, until Medicare" with the same value and line. Expected inheritance with an answer: "If it comes", then "What you might receive" and its form (the green line with it), then "If it is smaller, or later" unchanged; the not-ready card stays where it was. Because a page that uses the parts helper draws no <details> by hand, Healthcare's "Premium and rules" is now drawn by part() with the same title, status, words, boxes and Save, shut after a Save as before.
Changed: modules/estate/gifting/view.js, README.md; modules/estate/inheritance/view.js, README.md; modules/retirement/healthcare/view.js, README.md, module.test.mjs (S11); tests/ur-r3-more-on-this.test.mjs; CHANGELOG.md. No compute.js changed.
Rule: "More on this" is always links(): a question a person would ask, the page's name under it; it never offers the way on the hero's filled button already gives, and a box with nothing to choose from is not drawn.

## 2026-11-26  Auto, home, umbrella: an "Add the ... policy" link opens Policies on that kind (p10-08, p10-11)
Finding: Auto, home, umbrella's "Add the home policy", "Add the renters policy", "Add the landlord policy" and "Add the car policy" all opened Policies with no kind, so the add form started on Life; "Add the car's liability limit" opened the list, not the car policy; "Policy terms" read "all entered" with every deductible blank.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the links keep their words and carry the kind (#/insurance/policies?add=home, ?add=landlord, ?add=auto); Policies reads ?add once per address, opens the add form on that kind (its chip tinted, or "Other kinds" shown with it picked for a kind with no chip) and brings it into view, writing nothing; ?edit wins when both are there; "Add the car's liability limit" opens the one current car policy's form (plain with two or more); "Policy terms" says "deductible blank" when only a deductible is missing.
Changed: modules/insurance/policies/view.js, compute.js (addKindOf, added), README.md; modules/insurance/property/view.js, README.md; tests/ur-r2-insurance.test.mjs.
Rule: a link that says "Add the X" opens the add form with X already chosen; a fold's status says "all entered" only when every box in it holds a figure.

## 2026-11-26  Holdings: pills wrap, "No price yet", "kind not known" (p6-holdings-add-errors)
Finding: a long kind pill ("Balanced or target-date fund", "Other (gold, commodities, crypto)") and the label pills did not wrap and ran over the value at 320 px; a holding typed with its shares only read "$0"; an unknown kind's pill said "pick a class", a word the page does not use elsewhere.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the holdings lists carry a class and the page's own style lets their pills wrap inside the column; a holding with no price and nothing paid shows a muted "No price yet" where the value goes (headline, tiles and compute() unchanged); the amber pill reads "kind not known", beside the green line's "Pick its kind".
Changed: modules/investments/holdings/view.js, README.md, module.test.mjs (a comment); tests/ur-r2-holdings.test.mjs.
Rule: a pill wraps inside its column rather than run over a figure; a value that is not known is said in muted words, never $0.

## 2026-11-26  Estimated payments says where to pay in its first card (uj-j1-left-estimated-no-filled)
Finding: for one return paying its quarters itself, the first card said "$6,731 behind: pay it now" or "$3,509 due by 1/15/2027" and drew no button at all; where to pay was only in the payments card's foot ("Pay at irs.gov/payments ..."), below the fold on a phone.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a link out, "Pay on irs.gov ›", to the IRS's own payment page (the address the page already names; new tab; it writes nothing), at the foot of the first card, only in the "behind: pay it now" and "due by" cases of one return. It is the filled button, except while "What you paid" is open with its filled "Save payments" (a quarter behind and no payment typed, or just after a payments save), when it is outlined, so the first view keeps one filled button. "All four payments ... are in", the pay route ("Work out the W-4 change" stays the filled one), the IRA hold-back, two returns, the partners' case and the question are unchanged and get no link.
Changed: modules/taxes/estimated/view.js (PAY_URL; askPaid worked out before the hero; payLink), README.md; tests/ur-r1-left-for-later.test.mjs.
Rule: a page whose answer is "pay this now" names where to pay with a button in its first card; when the step is outside the app, the button says the site it opens and writes nothing, and it yields the filled look to a form the page has opened for the same step.

## 2026-11-26  The Tax report and Assumptions say one thing once (uj-j2-left-tax-report-headline, uk-k1-left-assumptions-zero)
Finding: with nothing paid in, the Tax report's headline said the same figure twice ("About $4,000 of federal tax for 2026; about $4,000 is left to pay at filing"); Assumptions with prices set to rise 0% read "The plan takes prices to rise 0% a year ... After rising prices, stocks gain about 7% ...".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the Tax report head reads "About $4,000 of federal tax for 2026, all of it left to pay at filing" when the two figures read the same dollars (one return, the "owe" verdict); every other head word for word as before. Assumptions at 0% (under 0.05%, where "0%" would be shown) reads "The plan takes prices to stay the same each year and stocks to grow 7%. With prices flat, stocks gain about 7% a year and cash gains about 2%.", a real rate of nothing "stays about the same"; 0.1% and up read as before. The checkers' note that the Tax report's one-line checklist is long was not taken (pinned, and no change named).
Changed: modules/reports/tax/view.js (taxAnswer), README.md; modules/system/assumptions/compute.js (assumptionsSentence only), README.md; tests/ur-r1-left-for-later.test.mjs.
Rule: a sentence never says the same figure twice or a change of nothing as a rise; it says "all of it" and "stay the same".

## 2026-11-26  Backups and the Change log say the sandbox quietly where it matters; their empty lists say what comes next; Backups leads on (p13-sandbox-words, p13-backups-empty-next)
Finding: in the sandbox both pages ended their intro with an amber box ("You are in the sandbox (a pretend plan). The copies listed are your real plan's; putting one back changes only the pretend plan.") above every state, the "Not connected" card included, though the top bar already says Sandbox and the action it warns about sits far below; an empty Backups said "No copies yet. The first one is made the next time your plan is saved after a change." without saying what a copy is for, an empty Change log said "after your plan is saved twice", which read like a rule; Backups had no way on to the Change log or Download a copy.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no box in either intro; in the sandbox a quiet grey line at the foot of "Copies (N)", after the rows and "Show all": "You are trying things out on a pretend plan. These are copies of your real plan. Putting one back changes the pretend plan only."; on the Change log directly under "Your last N saves": "You are trying things out on a pretend plan. The changes below are your real plan's." (and in its empty card "... Nothing is recorded for your real plan yet."); none in the Not connected, asking, failed or reading states. Empty Backups: "No copies yet. Your computer makes the first one the next time your plan is saved after a change, so you can go back if something goes wrong."; empty Change log: "Nothing yet. Change something on any page, then come back; each change after your first save shows here." Beside a drawn list Backups ends with "More on this": "What did each save change?" (Every save, with its day and time) to the Change log and "How do I keep a copy for good?" (Download a copy under Your data) to Settings. The reviewer's "Next: add what you own" row and the tinted hero were not built (2026-11-26: one "Set up my plan" on an empty plan; a long intro is one sentence on a phone); the icons stay the owner's.
Changed: modules/system/backups/view.js, README.md; modules/system/audit/view.js, README.md; tests/uq-q4-backups-sandbox.test.mjs (new); CHANGELOG.md.
Rule: a sandbox reminder on a page is one quiet grey line beside the thing it is about (the list, the action), drawn only in the state where it is true, never an amber box above every state; an empty list says what will fill it and what it is for, and keeps a true condition in plain words instead of a rule to follow.

## 2026-11-26  Glossary: search first, your words short, topics in one row (p11-glossary-first-view)
Finding: the Glossary spent its first one and a half screens on the search box and two groups of chips ("Words for your plan", ten for the invented family; "Browse by topic", seven) before the first word, then 222 rows, a page 11,775 px tall with no way back up.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a one-sentence intro ("222 money words the app uses, in plain English; tap one to open it."); "Words for your plan" shows five chips, the words from ages and family first (60 or over, 50 or over, children), the others behind one shut "5 more words" (never fewer than three behind it); the topic chips sit in one quiet row "Browse by topic" whose status is "6 topics" or the topic chosen ("Taxes"), and the count names the topic ("42 words on taxes, A to Z."); one outlined "Back to top" at the foot of the list (not one per letter: 23 rows of three words for a screen reader, and past the page's word line), shown only while nothing is typed; then "More on this" with three questions (the methods, the assumptions, the guesses), each row its question alone so the empty plan stays within its first-view words. The heading, the search box, the matches, the word rows and the shell's one quiet Next are unchanged; the menu name "Glossary" against the heading is the owner's to settle.
Changed: modules/ai/glossary/compute.js (planWordsFirst, added; compute(), forPlan() and search() unchanged), view.js, README.md, module.test.mjs; tests/uq-q3-glossary-first-view.test.mjs, tests/uq-q3-words-back.mjs (the invariance digests stand as stored); tests/first-view.known.json (ai/glossary plan lowered to 640, the empty plan stays 610).
Rule: a list of a household's words shows five, the ones from its ages and family first, the rest behind "N more"; a group of filter chips is one quiet row whose status says the filter chosen; a long list ends with one "Back to top", never one per section.

## 2026-11-26  Term vs permanent asks first, then answers (p10-05, p10-11, p10-15, p10-18)
Finding: every household landed on a 50-word intro and eight open boxes with illustration jargon, "Compare" below the first screen; once compared the verdict was a coloured line under two tiles with no filled button, the figures in a hand-written fold, and "More on this" two bare page names.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the question and one 13-word sentence, then five boxes (the four compute needs and the term's length, which decides the year of the cash value) and "Compare" wholly above 844 px at 390; the guaranteed value, the taxed-account tick and the return under the kit's "More details (optional)", open only when one holds something saved. Once compared, the verdict as the headline in one written sentence per case with no green or amber, one sentence on the return that decides it, the filled "Change the figures" (opens The figures in place, writes nothing), the two tiles; The figures, How this is worked out (4 things left out, the lifelong need first) and If you died along the way as shut parts of one card; "More on this" as two questions with the pages' menu names. Not taken: three boxes with the cash value folded (a required box never folds, R22), renaming the page (p10-06) and folding the empty form behind a button (p10-17), which are the owner's.
Changed: modules/insurance/term-vs-permanent/view.js, README.md, module.test.mjs; tests/uq-q2-term-vs-permanent.test.mjs; this page's lines in tests/first-view.known.json (lowered) and qa/first-view.known.json (removed).
Rule: a what-if page with nothing entered shows only the boxes its answer needs and the term that decides which figure to type, then its filled button on the first screen; to make it fit, help lines are shortened, never a required box folded.

## 2026-11-26  Saving for a home leads with its answer, one home to a row, our guesses in plain words (p5-hero-long, p5-gray-figure, j2-F28)
Finding: Saving for a home opened on "Saving for a home" and a six-line paragraph ("How much home your income supports, what a home would cost a month, the cash you need at closing, and when you will have it. Leave a box empty and we count the gray figure, what is typical for Ohio."), had no first card at all once saved, put "Up to about $506,850" beside "This home a month $1,540" (another home's payment), drew compute()'s "At 1614 a month this home is over what the lenders' rules suggest for your income." about the invented example, listed eight to ten figures on the home card, and wrote a goal in one tap with no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a first card on every visit whose heading is the answer and one sentence quoting compute()'s own figures: "See what a home would cost you" (no income, with one quiet row "Add your income ›"), "Your income supports a home of up to about $77,440" (a renter), "Your next home" with "Selling your house would leave about $92,200 after its loan and the costs of selling." (an owner; the design log's sentence word for word with a goal), "Your "House down payment" goal of $30,000 buys a home of about $124,000" (a renter's goal), and once saved "A $450,000 home would cost about $3,130 a month" with when the cash is there; over the income it says "That is more than lenders would likely allow for your income: up to about $77,440." instead of the raw amber line. "What your income supports" shows one home: "Up to about" beside "Its payment a month". The home card shows "A month" and "Cash needed" and folds the rest into "5 more numbers" ("Home owners' association fee (HOA)" spelled out). "An empty box uses a typical figure for Ohio, shown faint in the box." is the first line inside The figures, and "Our guesses for now: ..." shows from the first visit (without the price while the Example line names it). "Make it a goal" and "Change the goal" carry the kit's Undo ("Goal added: House down payment, $17,000." / "The House down payment goal is taken off the Goals page."). "More on this" asks "Is it better to rent or buy? Rent vs buy" and "How would a lender see my debts? What lenders see". The menu title "House down payment" stays the owner's.
Changed: modules/goals/house/view.js (heroWords, added), compute.js (mostHome, pageWarnings, added; compute() output unchanged), README.md, module.test.mjs; tests/uq-q1-house.test.mjs; tests/ue-e3-home.test.mjs and tests/uc-c3-empty-pages.test.mjs (the pinned words); tests/first-view.known.json (goals/house lowered to 170/10 and 130/3).
Rule: a page's first card is its answer on every visit, a heading and one sentence of about 25 words that quote the compute's own figures; a row of tiles is about one thing; a warning about an example is never drawn, and a warning about the person's own figures is said in money; a box's faint figure is explained where the boxes are, in plain words, never as "the gray figure".

## 2026-11-26  Performance: one answer, each account once, plain return words, a way on (p6-perf-headline, p6-jargon, p6-empty-hops, p6-hero-walls)
Finding: with only Brokerage measured, the page said its numbers three times (a 50-word lede with the plan's figure and the comparison, a "Growth" tile and "Plan assumes" repeating it, then a "Brokerage" card repeating the tiles and showing "What you earned +15.1%", the very figure hidden above), then "Reading the two numbers" named tiles the page did not draw ("Investments earned", "You earned") in terms ("time-weighted", "Modified Dietz") said before being explained; before any figure it showed a 43-word lede, a bullet list of compute's notes and a button that went only to Net worth's top, not its add form; no way on through the topic.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title (the measured part named, design log uf-f3 item 5) and one sentence after the share: "From 9/16/2025 to 9/16/2026: $120,000 grew to $151,000 with $11,992 added." (", with nothing added", "with $5,000 taken out", "fell to"; when money in or out turns the change the other way from what the investments did, ", so the investments themselves made −$6,992" stays, so the lede never says "grew" under a falling title); at most four tiles: "Brokerage earned", "You earned" only a point apart, "Plan counts on 6.1% / a year, for a mix of stocks and bonds", and with a figure "A plain mix made +X% / a year over 2022-2025: 70% stocks and 30% bonds in index funds" (the "Growth" tile gone); no account card for one measured account, one "Each account" card with a record each for two or more; the stretches between saved balances in a shut "2 more stretches" row (drawn only when an account has two or more); "Reading the two numbers" folded into "How this is worked out", plain first and the term after, naming only the tiles shown; the short-stretch note in plain words; "More on this" to Fees, Allocation and Backtest. Not ready: one sentence and one filled button, "Save today's totals on Net worth ›", or with no investment account "Add an investment account ›" straight to Net worth's add form for an investment.
Changed: modules/investments/performance/view.js, words.js (NO_ACCOUNT, NO_ACCOUNT_ACT, ONE_POINT, ONE_POINT_ACT, firstStep, flowWords, growthSentence, PLAN_TILE, benchTile, accountSub, EACH_TITLE, STRETCHES_INTRO, stretchSub, SHORT_NOTE, SHORT_STRETCH, howWords, WAY_ON, added; heroClause kept, no longer drawn), README.md, module.test.mjs (parts lists with "stretches", the comparison read from its tile); tests/up-p5-performance-one-answer.test.mjs.
Rule: a return page says each figure once: the answer in the title, what grew to what in one sentence, the assumptions and comparisons as tiles, each account once; a row of detail per stretch is a shut "N more" row; an explanation names only labels the page shows, plain words before the term.

## 2026-11-26  The AI helper's state is one true line (p11-assistant-down)
Finding: with no AI helper, Ask the plan opened on a three-sentence amber box telling a phone with no computer to "open Ollama", its filled button led away, and Plan critic and Explain a page said the same kind of thing after their button.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one line from the code's own state (no helper on this device; a saved computer not reached; a helper set up but silent; turned off), "Try again" filled only where it can help, the how-to and the technical rows shut under "How to switch it on" (shared words in modules/ai/health.js downWords, helperHere, techLines).
Changed: Ask the plan's down state (grey line, filled "See your plan's own answers" or filled "Try again", one "How to switch it on" part in place of "Show details"); Plan critic and Explain a page's notices after the tap (same line, own-answer buttons, "Open Settings" only when Settings can fix it, the how-to folded); both now also catch a chosen model that is not installed.
Rule: the helper's state is one true line for this device; "Try again" is filled only when it can help; the how-to is one tap away.

## 2026-11-26  Retirement contributions: the first card says what the plan has (p7-contributions-ask)
Finding: with a 401(k) on file and nothing going in, the page opened on "Retirement contributions" and a lede ending "until you retire", then a three-way question card whose filled button assumed the answer ("Yes, it matches: add what Riley puts in"); the retired couple and the empty plan read the same generic lede, a $0 "None" row read "$0 a year into retirement accounts", and "Remove this contribution" and the one-tap answers wrote at once with no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the first card leads with what the plan has, then the action (pure lead.js, seven states): money going in keeps "$18,870 a year into retirement accounts" as it was; a 401(k) with nothing going in reads "Nothing goes into Riley's 401(k) in this plan" / "Many employers add money when you put some in, called a match: free money worth getting in full." ("You said Riley's job has a retirement plan." first when it was said; several 401(k)s named) with the filled "Add what Riley puts in" (opens the form, claims no match), the outlined "No match at Riley's job" and "That 401(k) is from a job Riley left" and the muted "Not sure? ..." in the same card, and no question card of its own; no account at all with the one-tap 401(k) card below: "No retirement account in the plan yet"; another answer card below: "Nothing goes into retirement accounts in this plan" / "What you put in each paycheck, and what an employer adds, grows your savings until you retire."; accounts and nothing asked (the retired couple): the same headline over "Still putting money into an IRA, a Roth or another account? Add it below. If not, nothing is needed here." with the form open as before (R20); nothing on file: "No retirement accounts in the plan yet" and the filled "Add your accounts ›"; only bank rows: the same headline over the bank line. The question card kept elsewhere (the family's Bo, money going in for Ana) has the same "Add what Bo puts in". "Remove this contribution" goes through ui.removeWithUndo ("Removed: $300 a month into Bo's Roth IRA." with its Undo where the row stood, the leftover answer put back with it); "No match at X's job", the old-job answer and "No plan or no match at X's job" keep their words and gain the kit's Undo ("The question about X's job is back.").
Changed: modules/retirement/contributions/lead.js (leadOf, askKind, NOTHING_IN, MATCH_WORDS, new), view.js, README.md, module.test.mjs (the noAccount hero words); tests/up-p3-contributions-lead.test.mjs; docs/CONVENTIONS.md (retirement/contributions off "Not converted yet").
Rule: a page that asks about money starts with what the plan holds for it in one plain sentence, and its filled button never assumes an answer the person has not given; a question whose answers are the page's only action stands in the first card, said once.

## 2026-11-26  Contribution limits: no room without pay, the account words in plain words, a way on (p6-limits-blank, p6-jargon, p6-hero-walls)
Finding: a retired couple and a widow with a pension and Social Security but no pay read "Each of you can put up to $8,600 in an IRA this year" or "You have $8,600 of room left this year": the gate counted any income, though an IRA takes only pay (IRC 219(b)(1)(B), 219(f)(1)); the hero said "tax-advantaged" and "taxable brokerage", rows said "catch-up from 50", and the page ended on two outlined buttons.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the gate asks for pay (payKnown), not income; the gate's lede says why in two sentences ("A 401(k) or IRA takes only pay from work or business profit, not a pension, Social Security or withdrawals. An HSA needs a high-deductible health plan, not pay."); the hero says "(retirement and health accounts with a tax break)"; the extra with age is "(includes $8,000 extra allowed from age 50)"; HSA, FSA, gift and Roth words spelled out where said; a "More on this" card last in place of the Deadlines' buttons.
Changed: modules/investments/limits/view.js (the gate, the hero's second sentence, sub(), noHsaWhy(), generalLimits() with the next-dollar line last, roth-how, deductSay(), the links card), its README and module test, tests/up-p2-limits-page.test.mjs, CHANGELOG. compute.js untouched; first view 276 words, 23 figures (no rise; link asks shortened to pay for it).
Rule: no room is said for an IRA or 401(k) without pay on the Income page, unless money is already typed as going in; an account kind is said in plain words where it first appears on the first view; a page's way on is the links card, last.

## 2026-11-26  Financial statements and Annual review pack lead with the answer (p12-04, p12-08, p12-17, p12-18)
Finding: Financial statements and Annual review pack still opened with the report kit's filled "Print or save as PDF" above the sheet, with no answer before it; the review's opening paragraph held every figure in one run ("Net worth went from $257,000 on January 1, 2026 to $287,100 today: up $30,100. 0 of 11 months were reviewed. The plan's health today: 76 out of 100 (good)."); the statements put debts and money going out in brackets ("($120,000)"), said "Balance sheet", "Income statement, a year (from the plan)" and "By owner / Own / Owe / Net", and an empty plan's gate listed what was missing under a filled button named "Net worth"; the review printed empty sections as failures ("No goal is marked reached yet.", "No months were marked reviewed: the Monthly review page ...", a page since renamed Monthly check-in), and its year chips saved the plan just to switch the view.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: as the 2026-11-26 "Reports lead with the answer" entry did for three reports, each page opens with one card before the sheet: a headline worked from the same compute as the sheet ("Your net worth is $287,100", "You owe $10,800 more than you own"; "Your net worth is up $30,100 since January 1, 2026, to $287,100"; "In 2026 so far you kept 41% of the $44,234 that came in"; "Nothing from 2025 is in the plan yet"), a short version of one to four lines under 20 words (what you own and owe, a year in and out and what is left; months checked in on, goals, the health sentence as the sheet says it), "(partly our guesses)" where it rests on them, then the one filled Print. The review's bank-file caveats stay on screen in one quiet line under the list; the year chips stay above the card and only redraw. The statements say each term once in brackets after plain words ("What you own and owe (the balance sheet)"), no amount in brackets, a short total in words with the amount positive ("Short $480"), "Whose / Owns / Owes / Net worth"; their gate says what the sheet is and what to add first, with one filled "Add what you own ›" and an outlined "Add what comes in ›". The review draws a section only when it holds something and names the rest in one line before the foot ("Not in this review yet: months you checked in on (the Monthly check-in page walks through one in ten minutes), goals and next year's moments.").
Changed: modules/reports/statements/view.js (statementsAnswer, added), modules/reports/annual-review/view.js (reviewAnswer and healthWords, added), their README.md and module.test.mjs; tests/up-p1-reports-statements-review.test.mjs. report-kit.js and both compute.js unchanged.
Rule: every report opens with its answer, a short version and then printing; a report's sheet shows a section only when it holds something and names the empty ones once with the way to fill them; a money figure owed or going out is said under a label, never in brackets; switching a view (a year, a tab) redraws and never writes the plan.

## 2026-11-26  Asset location: a headline and one sentence, kinds keep their names (p6-jargon, p6-us-lowercase)
Finding: Asset location's first card held the rates, "qualified" on your 1099, "non-qualified dividends" and "foreign tax credit" in sentences of 25 words and more; the swaps read "buy us stocks"; the Roth card read "Not classified yet 100%" and "Ideal: Not classified yet 100%".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a headline and one sentence from the code's figures ("Two swaps could save about $155 a year in tax" / "Today you pay about $461 a year in tax on what your taxable accounts pay out; placed better, the same mix would cost $306."), with its own words for one kind of account ("Nothing to move between accounts"), no swap or a tie, and small swaps; the rates and the four rules of thumb in one shut part "How this is worked out" (status "12% and 15%"), each tax word said plainly first and the form's word "qualified" once; kinds kept as written inside sentences ("buy US stocks"); an account whose holdings have no kind shows no Ideal line but "ACME has no kind yet (stocks, bonds and so on), so this page cannot place it. Pick one on Holdings." with an outlined "Pick a kind for ACME ›" to its edit form. No figure moved.
Changed: modules/investments/asset-location/compute.js (inSentence, noKind added), view.js (heroFor, swapLine, unsortedLine, RULES added; adopts core/ui/more.js), module.test.mjs (S11), README.md; tests/uo-o5-plain-tax-words.test.mjs.
Rule: a page's first card is a headline and one sentence of about 25 words; rates and rules of thumb go behind "How this is worked out"; a stored name ("US stocks") is never lower-cased into a sentence; a comparison is never drawn for something with no kind on file: name it and give the tap that fixes it.

## 2026-11-26  Dividends: the two amounts for the Federal estimate's boxes, and a button to them (p6-jargon)
Finding: Dividends said "type that under “Qualified dividends” and the rest under “Other income taxed at regular rates”" on the "Federal estimate page" in one long notice: the reader had to subtract to find the second amount, and had no way to the boxes.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a card "On your tax return" after Month by month: the kind in plain words first ("About $1,044 of that is dividends from stock funds, which are taxed at a lower rate."), one row per box named as it reads on the Federal estimate ("“Qualified dividends” $1,044", "“Other income taxed at regular rates” $2,560"), and one outlined "Type them on Federal estimate ›" to that page's own address for the box (?show=qualifiedIncome, which opens the part holding both); one box only when all or none is taxed lower; no card when everything sits in retirement accounts; holdings that pay nothing on file read "No dividends or interest on file" with the step to Holdings, not "About $0 a year" and four tiles of $0. compute()'s notes and figures are unchanged.
Changed: modules/investments/dividends/compute.js (taxBoxes, BOXES_HREF added), view.js (boxesFor, noneFor, BOX_NAMES added), README.md; tests/uo-o5-plain-tax-words.test.mjs.
Rule: when a page tells a person to type figures on another page, it writes each amount beside the box's own name and gives one tap to that page's address for the box.

## 2026-11-26  Check a statement: one sentence, below zero folded, the answer first (p11-reconcile-form)
Finding: Check a statement opened on a 45-word intro, an Account box, two dates, two balances and two ticks both reading "This balance was below zero (overdrawn)" above a lone box, with "often called \"Ending balance\"" under the box already labelled Ending balance; the answer read "Your transactions and the statement don't agree" before saying by how much.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one sentence naming the four things ("Type four things from your statement (its first and last day, its starting and ending balance) and this page checks them against your transactions."); with one account that holds transactions no Account box, its name in the sentence; below zero is a typed minus or a tick, the two ticks under one quiet line "A balance below zero?", each on its own words' row and naming its balance, the fold open by itself while a checked balance was below zero; the self-echo help removed (the card's "New balance" help stays); the answer leads: "It matches: your transactions agree with the statement" or "Off by $58.88: the statement ends lower", then the ideas card "Where to look". The ticks keep working as before (signedAmount); a minus, a tick or both give the same sum.
Changed: modules/transactions/reconcile/view.js, README.md; tests/uo-o4-statement-pages.test.mjs.
Rule: a rare case asked in words waits behind one quiet line and names what it is about, so two questions never read the same; a help line says something its label does not; a check's heading is its answer, with the amount when it is off.

## 2026-11-26  Statement reader without the computer: one line and Import (p11-statements-nohelper)
Finding: on a phone with no computer behind it, Read a statement showed "AI unreachable: only PDFs with real text can be read", an amber "This page needs your computer: the pill at the top should say Saved on your computer..." and then the three steps anyway (with no account, a 70x19 px "Net worth" link); at 320 px the page scrolled sideways (353 px, the helper pill did not wrap).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: without the computer one card: "Read a statement", "This needs your computer, so it can't read a statement on this phone. A file downloaded from your bank works here instead." and one filled "Import a bank file"; no pill, no steps. With the computer the owner's steps stay as chosen on 2026-09-15 (Choose a PDF or picture, Take a photo with the file name beside, Read the statement off until a file is picked), the computer and helper words cut to one line, the pill wraps, and with no account "First add the account the statement belongs to." with an outlined 44 px "Add an account" (Net worth's add form, back here after).
Changed: modules/transactions/statements/view.js, README.md; tests/uo-o4-statement-pages.test.mjs.
Rule: a page that cannot work where it is opened says so in one line and offers the page that does, by its own name, as its one filled button; it never draws steps as if they would work.

## 2026-11-26  Papers named as people say them; the estate pages end with questions (p10-12, p10-11, p10-05)
Finding: Estate documents for one adult listed "Will: You" and "Financial power of attorney: You" under "For the household" after a four-sentence intro, and it and Legacy goals ended with bare page names ("Beneficiaries", "Give some now").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: rows read "Your will" (one adult, nobody on file, or an adult left unnamed) or "Ruth's will" (each of a couple) under "Your papers" or "For each of you"; "For the household" holds only the guardian; the intro is two short sentences ("Tap the square beside a paper to mark it signed..." unchanged) and the rest one shut part "More about these papers · one lawyer visit" (kind "item", at the intro's size, kept open across a tick); both pages end with "More on this" rows that ask the question and name the page; Legacy goals leaves that card out on a plan with nothing on it yet.
Changed: modules/estate/documents (compute.js: paperName, paperNameIn, paperGroups, adultCount, additions only; view.js; README; module test "S11"), modules/estate/legacy/view.js and README, tests/uo-o3-estate.test.mjs.
Rule: a per-person paper is named with the possessive ("Your will", "Ruth's will"), never "Label: Name"; a household heading holds only what is the household's own.

## 2026-11-26  Beneficiary audit's marks in words (p10-12, p10-16)
Finding: every row of Beneficiary audit began with an empty square, a check mark or a warning sign and no word said what it meant; it looked like a tick box but tapping the row opened its form.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no new "checked" state (lead's decision); each row's mark is words in the app's pill after the name, "no one named yet" (amber), "looks right" (green), "needs a look" (amber); the row button's spoken name starts "Chase checking: no one named yet, add who"; the line under the headline says "Tap the ones marked “needs a look”"; tapping a row still opens its form.
Changed: modules/estate/beneficiaries/view.js (markOf, rowLabel, additions), its README and module test (words pinned on purpose), tests/uo-o3-estate.test.mjs.
Rule: a mark that carries a meaning is words in a pill, never an emoji alone.

## 2026-11-26  HSA and FSA: one question first, Save in sight (p9-hsa-form-first, p9-hsa-save-form)
Finding: the page opened with "An HSA can cut your tax three ways" and "The figures: not set yet" open on two choice lists ("Health plan for the HSA", "Who the plan covers") and two money boxes, Save below the first screen; after a save the answer showed but the same form stayed open under it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one question by chips, "Does your health plan allow an HSA?" Yes, just me / Yes, a family / No / Not sure (none on for a new plan; a chip is a tint and saves nothing), then one box "What you put in this year" whose help is the limit for the answer, from compute.js's new coverLimits (the 55-or-over extra in words, "That is the most allowed.", "That is $300 over the limit: type less, or the extra is taxed."); who is covered, the employer's money and the FSA under "More details (optional)"; No and Not sure each a sentence (Not sure saves no cover, read as one person as before); an FSA with no such plan gets its own answer ("Your FSA saves you about $475 of tax this year"); after Save the answer leads, "Saved. <answer>." carries an Undo, and the saved part stays open, "set by you" (R17: folding it after a save is parked for the owner).
Changed: modules/taxes/hsa-fsa/view.js (the cover chips, answerFor key fsaOnly), compute.js (coverLimits added), module.test.mjs (the first view's one box), README.md; tests/uo-o2-hsa-first.test.mjs; tests/first-view.known.json (HSA and FSA's plan boxes entry gone, 4 to 1).
Rule: a form that depends on one answer asks it first by chips and shows the limit for that answer as the box's help, worked out by compute.js; the plan changes only at Save.

## 2026-11-26  Social Security opens on its answer and one line (p8-ss-editor-first-view, p8-empty-wordy-hero)
Finding: with people on file the hero was "$58,656 a year from Social Security" over a seven-line paragraph (today's dollars, the projection, the top-up and the survivor sentences) and a privacy line; the Future earnings select was cut off at "keep earning about the same until I re"; a person with no figure was a shut row reading "nothing yet", with no hint that money was missing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero is the yearly figure and one line, each person's monthly amount and starting age ("Pat's $3,044 a month from 67, Lee's $1,844 a month from 67."); the survivor and top-up sentences move to a shut row under the people ("If one of you dies · the smaller stops"); "in today's dollars" and "nothing is sent anywhere" move word for word into How this is worked out; a person with no figure reads "not set yet" and their row opens at the amount box; "won't get it" says so with the Undo button it names; Future earnings reads "Same pay until I retire" / "No more pay from now". The owner's pass-4 folds (one per person, the first open, the one saved stays open, green Saved) stand: the reviewer's "collapse every person row" was not done.
Changed: modules/retirement/social-security/view.js (heroLine, FUTURE_LABELS added), module.test.mjs (two pins of moved words), README.md; tests/uo-o1-ss-first-view.test.mjs.
Rule: an answer page's hero is the answer and at most one line naming each person's part of it; what-ifs about a couple (a death, a top-up) are a shut row under the people; select choices are short enough to show whole at 320 px.

## 2026-11-26  Future pay says what it is worth today, the rate one tap away (p5-human-capital-jargon, p5-tiles-orphans)
Finding: Human capital opened with no sentence: tiles "Your future pay, in today's dollars" and "95% / Of everything you have / is pay still to come", each row ending "... its future pay is reduced by 6.0% for each year away, to give its value today."; with nothing typed two filled-looking buttons "Income" and "People".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the first card's heading is the answer ("The pay you both have yet to earn is worth $3,157,155 today, 95% of everything you have"; one earner "you", three "you all"; nothing saved, near retiring and retired each said in words, never a zero), with two tiles inside, "After tax / what the household would keep of it" and "Saved now / the rest of what you have"; each row reads "$101,400 a year for 29 more years (to 65) is worth $1,967,269 today, as an average job."; the rate, its reason and the after-tax figures moved to a shut "How this is worked out" beside the pinned "How steady is each job?" (status "Bo: uneven" as before) in one parts card; nothing to value: one filled "Add your pay" (or "Add birth dates") and a quiet link; the amber life insurance lines and the steadiness Save stand. The page title "Human capital" is the owner's to rename and was left.
Changed: modules/career/human-capital compute.js (whyNotReady, headline, RATE_WORDS added; compute() untouched), view.js, module.test.mjs (S11: the how part beside), README.md; tests/un-n5-answer-first.test.mjs; tests/first-view.known.json (words 290 -> 280, figures 13 -> 11).
Rule: on Future pay the first sentence says what the pay still to come is worth today and its share of everything; a discount rate is never on the first view, only the result it gives.

## 2026-11-26  Salary and raises opens on what the pay grows to (p5-hero-long, p5-career-pages-answer, p5-tiles-orphans)
Finding: Salary and raises opened with "Your pay ahead" over a five-line intro and three more lines of help, then tiles "Pay a year now" (half empty) and "Still to come before retiring" with a three-line caption; "More on this" was three bare names; nothing typed read "Add your pay on Income" after two sentences.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the heading is the answer, what the pay is now and what it is ten years on in today's dollars ("Your pay of $163,800 a year buys about the same in 2036: the raises only keep up with prices"; "grows to about $X by 2036", "buys less each year"; a shorter look when a job ends sooner, said in one line; no year ahead said so), shown whether or not raises were saved; tiles "Pay now / a year before tax, 2 jobs" and "Still to earn / before retiring, in today's dollars"; "More on this" rows ask "Would another job pay more?", "Where do I change my pay or raise?", "What if prices rise faster?"; nothing typed: "How will your pay grow?" and one filled "Add your pay"; a household on a pension or Social Security: "No pay from a job to grow" and a quiet "Still working? Add your pay ›". The raise table, "What moves it most" and every fold stand.
Changed: modules/career/salary compute.js (whyNotReady, headline, LOOK_AHEAD added; compute() untouched), view.js, README.md; tests/un-n5-answer-first.test.mjs; tests/first-view.known.json (words 450 -> 420).
Rule: on Salary and raises the first sentence says what the pay is now and what it is in today's dollars ten years on; "More on this" rows are questions.

## 2026-11-26  Job offer compare leads with the answer (p5-offer-first-view, p5-hero-long)
Finding: a seven-line intro, two hand-written folds ("Your job now: the first year $83,120 kept", "Your job now: the figures"), then "An offer" with ten or more boxes: 2,893 px, and the comparison was never seen first.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no offer: one line on what the job now keeps a year and three boxes (who, salary, bonus), the rest under "More details (optional)"; with offers: "Which pays more" by how much a year after tax and the commute, what the offers' blank boxes leave out, the jobs as rows with Change and Remove, "+ Add another offer"; the job now's figures and settings in "Set my own numbers", the first-year lines in "How this is worked out"; no job on file: "Add my pay" first, the offer form still open (R20).
Changed: modules/career/offer-compare (compute.js additions perYear, vsCurrentYear, ifStockHalvesYear, leftOut, verdict, SAME_WITHIN, LEFT_OUT; view.js; README; module.test.mjs), tests/un-n4-offer-first-view.test.mjs, tests/ue-e1-remove-undo.test.mjs (the line now stands in the list), tests/first-view.known.json (counts lowered), tests/worked-balance-invariance.test.mjs and tests/un-n4-words-back.mjs (the stored digests stand: the old words are put back before they are compared).
Rule: A comparison page says first which choice pays more, by how much a year, and what its blanks leave out; the one blank that is not like for like is named, not asked first.

## 2026-11-26  Compare what-ifs and Advisor's plan: a short start (p12-06, p12-11, p12-08, p12-14, p12-19)
Finding: Scenario compare opened on a 45-word paragraph, the chips, a separate card holding only "+ Make your own" and bare page names under "More on this"; a new what-if's green line sat at the top of the page and the result carried a 55-word caption ("... The chance is rounded to the nearest 5. ..."); a plan without the basics got a list and a filled "Will the money last?". Advisor's plan opened on 65 words with "same engine" and about twelve empty boxes each with "yours: 65" under it: 2,513 px, no filled button on the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Compare's first card is "Compare what-ifs", two short sentences ("Try a change on a copy of your plan and see both side by side. Your plan only changes if you tap Make this my plan on one of them.") and one row of chips ending "+ Make your own" (the same row in "Another one"); a what-if just added or saved has its green line first on its own card, over its figures (Remove keeps its line with Undo at the top); under the figures one sentence ("Money in today's dollars; every version is tried on the same 400 pretend futures.") and the rest in the shut part "How this is worked out · 400 pretend futures"; a tie says "The same answers as your plan."; a what-if that cannot be worked out keeps its card, what it needs, Edit and Remove; a plan that cannot run shows the retirement pages' block from modules/retirement/needs.js with one verb button; "More on this" asks "How does an advisor's plan compare with mine?", "How far would one change have to go?" and, while the chance reads "about", "What is my plan's exact chance?". Advisor's plan says "Got a plan from an advisor? Type in the figures from their report; a box left empty keeps your own.", shows first the lead's four figures (stock return, inflation, retirement age per adult, spending a month: ADVISOR_FIRST) with the person's own figure grey inside each box ("yours: 65") and the filled "Compare" at about 790 px at 390 x 844 (page about 1,110 px), and every other accepted figure, the fee, the quoted chance, the firm, the date and the notes under "More details (optional)", which opens by itself when one of them holds something; its "More on this" asks "What if I change one thing myself?" and "What does my own plan assume?". The page name "Scenario compare" and "Make this my plan" with its green line and way back are unchanged.
Changed: modules/scenarios/compare/view.js (CAPTION, HOW_SAYS, howWords, MORE_ROWS added), module.test.mjs (two lines that pinned the old link and counted every part), README.md; modules/scenarios/advisor-plan/compute.js (ADVISOR_FIRST added), view.js, module.test.mjs (S11), README.md; tests/un-n3-compare-advisor.test.mjs; tests/wording-verify.test.mjs (l001: Compare now draws the shared needs block).
Rule: Compare's first card is at most two sentences and one row of choices with making your own among them; a what-if's green line sits on its own card; the caption under the figures is one sentence, the rest in "How this is worked out". Advisor's plan shows at most five boxes and its filled "Compare" on the first screen at 390 px; the other figures wait under "More details (optional)" and open it when they hold something; "More on this" rows on both pages ask a question.

## 2026-11-26  Categorize: one filled button, a row's own button says File, the owner's line (p11-categorize-filled-ok, p11-cents-mixed)
Finding: with eight payees Categorize showed nine filled buttons ("File all 8 suggested" and a filled "OK" on every row), and "OK" did not say what it did; a single transaction's row said "-$129 in total", a total's words and no cents.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "File all N suggested" is the one filled button while any row has a suggestion; a row's own button is outlined and says "File" (read aloud as "File Pine Street Diner under Gifts and giving"); with no suggestion "Ask the AI to suggest" is the filled one (only when the helper answers), handing over to "File all N suggested" once its suggestions are in; "All filed" has the filled "See where the money went". A filing says the owner's line with its Undo: "Pine Street Diner filed under Gifts and giving (3 transactions). Every Pine Street Diner from now on goes there too."; "File all" keeps its count and Undo. A row of one transaction shows cents and its day ("-$36.32 on 10/4/2026"); two or more a whole-dollar total and their span. The select stays (chips were not shorter with 31 categories); the word "file" and the page name stand.
Changed: modules/transactions/categorize/view.js, modules/transactions/categorize/compute.js, modules/transactions/categorize/README.md, tests/un-n2-categorize.test.mjs, tests/ue-e1-remove-undo.test.mjs
Rule: one filled button per screen; a row's button is outlined and names its act; a single transaction shows cents, a total whole dollars.

## 2026-11-26  Ledger: the totals read as one sentence over the real span (p11-ledger-tiles, p11-cents-mixed)
Finding: the Ledger opened with three tiles of half-sentences ("Money in / all time" for six months of lines, "Money out / transfers between your accounts not counted" wrapping to three lines, "Kept / 132 transactions, 12 uncategorized"), and the lines with no category were counted on the tile and again in the box under "Showing".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the totals stay first (design log 2026-09-15, F1) as one sentence over what is showing: "From May to Oct 2026 you took in $27,426, spent $13,948 and kept $13,478." with "Moves between your own accounts are left out." under it; a month set reads "In Oct 2026 ...", a category or "money out only" names only the side that is not zero ("... you spent $250."), more out than in "... and spent $150 more than came in.", nothing matching "No transactions match what is showing.", a card whose file is missing is said in the note. The lines with no category are counted once, in the box with "File them in a few taps"; totals are whole dollars, rows keep their cents. "Showing" and its fold are as the owner chose.
Changed: modules/transactions/ledger/view.js, modules/transactions/ledger/compute.js (totalsWords, spanOf; compute's own result unchanged), modules/transactions/ledger/README.md, tests/un-n2-ledger.test.mjs
Rule: a page's totals are one sentence with the real span ("From May to Oct 2026"), never "all time"; a count is said once on the first view.

## 2026-11-26  Tax, year by year: the flat rate in a person's words, a way to the switch, a year that leads with its tax (p9-projection-dev-notice, p9-projection-rows)
Finding: the page said "The projection pages still use the flat 15% setting ... switch Will the money last? to the federal brackets", repeated it in a "Flat setting would say" tile, gave no way to switch, and each year read "$20,283 ordinary · $34,800 Social Security ($29,580 taxed) · ..." over three grey lines.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the note says "The retirement pages take one flat 15% off money taken from pre-tax accounts: $X over these years. At the real rates it comes to $Y. To use them, tap Work out tax at the real rates on Withdrawal order." with one outlined "Open Withdrawal order" (the switch's save stays Withdrawal order's own); no tile repeats it; "Years by bracket" is a short value ("30 of 31 years") with its sentence; a year leads with year, ages and tax and says under it "Counts $X pay and withdrawals, $Y of Social Security, $Z gains · 10% bracket".
Changed: modules/taxes/projection (compute.js flatNote, FLAT_NOTE_END, FLAT_NOTE_HREF, mainBracket, rowLine; view.js; README); tests/un-n1-tax-pages.test.mjs; tests/un-n1-words-back.mjs.
Rule: a page that is not the home of a setting never saves it: it says what the setting changes in figures and sends the person to the page that owns it with one outlined button. Money words on screen are "pay and withdrawals", never "ordinary".

## 2026-11-26  Bracket explorer: the answer, one sentence, two tiles (p9-brackets-length, p9-hero-density-everywhere)
Finding: "You are in the 22% bracket" sat over a 40-word paragraph and four tiles before the what-if, the slices and the bracket list.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the headline, then one sentence of about 25 words ("$124,733 of taxable income in 2026. The next dollar costs about 23 cents in federal tax; the 24% rate starts $86,667 further up."), then two tiles, Room left and Overall rate; Bracket, Next dollar, Deductions and the longer sentences sit in the shut part "3 more numbers" with the status "$33,538 deducted". The what-if chips, the slices and the bracket list keep every figure.
Changed: modules/taxes/brackets (compute.js nextLine; view.js; module.test.mjs "S11"; README); tests/un-n1-tax-pages.test.mjs.
Rule: a hero body is one sentence of about 25 words that answers the page's question; the other figures go one tap away in a part of core/ui/more.js.

## 2026-11-26  Allocation's rows say now and aiming for; Stocks by age says your mark in words (p6-allocation-words, p6-hero-walls, p6-jargon, p6-glide-chart, p6-glide-link-target)
Finding: Allocation's first card ran six lines and a note on "the 5/25 rule", said "90% in stocks" over rows adding to 91, and its rows read "US stocks off target 58% of 50% / $513,000 held; trim $73,250 to match"; Stocks by age marked the person with a small red square named only "Red: where you are now", called the schema's 70% / 50% "your plan's path" before anything was chosen, and linked "People page" in running text (89x19).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each row reads the kind, a pill ("too much" / "too little" in amber where the drift rule flags it, "on track" in green), "58% now", and under it "Aiming for 50% · sell about $73,250 · $513,000 held" ("none" where nothing is held or aimed for, "right on it", "close enough"); the value stays short so the kind's name keeps its line at 320 px. The first card is "4 kinds of investment are off your target" and one idea ("You hold 90% in stocks and real estate, aiming for 70%. The biggest gap is bonds: 8% now, aiming for 25%."), its stock share the same figure Holdings and Stocks by age say, then one quiet 44 px link "See the trades on Rebalance ›" (no total to move: Rebalance has it); the rule is shut under "How this is worked out · over 5 points". Stocks by age draws your mark in the accent colour, amber only where compute() flags the gap, says "You: 90% in stocks, 20 points above your plan's path." under the chart, and its legend tells the thin line from the square; with the schema's own shares the headline is "A typical path: 70% in stocks now, about 50% when you retire"; no birth date: one sentence and an outlined "Add a birth date on People ›".
Changed: modules/investments/allocation/view.js, words.js (rowNow, rowValue, rowPill, rowSub, stockSum, driftHead, driftLede, ruleWords, ruleStatus, added), README.md, module.test.mjs; modules/investments/glide-path/view.js, compute.js (TYPICAL, isTypical, added; compute() output unchanged), risk.js (youWords, youColor, added), README.md, module.test.mjs; tests/um-m3-allocation-glide.test.mjs; tests/wording-review.test.mjs (the pinned sentence now in words.js).
Rule: a row against a target says both numbers by name ("now", "aiming for") and the dollars in a verb; a figure that sums rows is the rows' own rounding; a person's mark on a chart is never red, is said in words beside the chart, and is amber only where the page flags the gap; a default share is called typical until the person chooses one.

## 2026-11-26  Policies leads with who has which insurance (p10-07, p10-11, p10-15)
Finding: with policies on file Policies opened with tiles that mixed life with disability ("$0 / Bo: life insurance / disability $3,000 a month"; "$250,000 / Ana: life insurance / no disability insurance on file"), the premiums first and biggest, no filled button on the first screen, and ended with "What the policies are for" holding two bare page names.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one sentence on who has which insurance and who has none ("Ana has life insurance but no disability insurance; Bo has disability insurance but no life insurance."; one unnamed adult "You have ..."), a line per kind of protection ("Life insurance  Ana $250,000 · Bo none", "Disability insurance  Ana none · Bo $3,000 a month", long-term care only when someone has it) with "none" in grey words, the premiums as one quiet line ("They cost $1,380 a year ($115 a month).") and one filled "See how much coverage you need" (Life insurance needs); the page ends with "More on this" from core/ui/more.js, each row a question naming its page (Disability, Auto, home, umbrella, Stress tests). The empty page, the three-box add form, "Add this policy", the list, saves and Undo are unchanged.
Changed: modules/insurance/policies/view.js, compute.js (COVER_KINDS, coverSummary, added), README.md, module.test.mjs (S11); tests/um-m2-insurance.test.mjs.
Rule: a page that lists a household's protection opens with who is protected against what and who is not, in a sentence; a missing kind of protection is the word "none", never $0; what it costs is a quiet line, not the headline. "Cover" is only a verb on screen.

## 2026-11-26  Auto, home, umbrella: a gap is amber, a suggestion is a suggestion, a link says its step (p10-08, p10-11, p10-15)
Finding: the checks drew emoji triangles for every check that was not fine, so "An umbrella policy of $1,000,000" (a suggestion for a household with none) read like a failed check; two links both said "Go there ›"; with policies on file the first view had no filled button; the page ended with two bare names.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a small dot drawn by the page in the app's colours (amber for a real gap, green for a good one, quiet grey for a note and for a suggestion) with a spoken name, no emoji; the suggestion reads "Worth adding: an umbrella policy of $1,000,000"; each link names its step ("Add the home policy ›", "Add the car policy ›", "Add the landlord policy ›", "Change its kind on Policies ›", "See your cash ›"); with nothing on file the hero is two sentences and keeps its one filled "Add your policies"; with policies on file the first gap's step is the one filled button under the tiles (and not drawn again in the list), else "Change your policies"; "More on this" asks "What policies do you have? Policies" and "What could a lawsuit reach? Net worth". The page's first-view entry is gone (158 words with a plan, 88 empty, both within the budget).
Changed: modules/insurance/property/view.js, README.md, module.test.mjs (S11); tests/first-view.known.json (insurance/property removed); tests/um-m2-insurance.test.mjs.
Rule: on a page of checks, colour says good, attention or a suggestion through the app's own green and amber (grey for a suggestion), never through emoji; a suggestion starts "Worth adding:"; a link says what it does, never "Go there".

## 2026-11-26  Cash-value model asks for the years paid first (p10-09, p10-11, p10-15)
Finding: with a whole life policy the page showed the tile "? / Earned so far / enter the years paid below" and a hand-written fold "From the statement and the illustration  3 to fill in" that opened itself with eight boxes, two of them named in jargon ("surrender value", "in-force illustration").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no "?" tile; while the years paid are missing the card says "Tell us how many years you have paid premiums, and this shows what the policy has earned a year on them." over one box and the filled "See what it has earned"; the comparison's boxes are a shut part of core/ui/more.js ("The figures", status "not set yet" or "N set by you", open once after its Save), opened by the one filled "Compare keeping it with cashing in" while the comparison waits; the boxes say "What the insurer would pay if you canceled today" (the "surrender value" on your yearly statement) and "Cash value then, from the insurer's projection" (ask the insurer for an "in-force illustration"); the page ends with "More on this" (Life insurance needs, Term vs permanent), the empty hero's outlined "Thinking of buying one?" becoming its second row. The page's name is the owner's and stays.
Changed: modules/insurance/cash-value/view.js, compute.js (missingKeys, added), README.md, module.test.mjs (S11, opening writes nothing); tests/um-m2-insurance.test.mjs.
Rule: a page that cannot answer yet asks for the one figure it needs first and says what it will then show, never a "?" in a tile; figures from paperwork wait in a shut part, each named in plain words with where to find it.

## 2026-11-26  Goals opens with its answer; a goal row is two short lines (p5-goals-no-answer, p5-goals-row-dense, p5-tiles-orphans)
Finding: with goals on file Goals showed three tiles ("Goals 4 / none reached yet", "Saved so far", "Needed each month $3,287 / you are putting in $950") and no sentence, so the reader had to subtract to learn how short they were; a goal with no date showed "$0 Needed each month"; each row wrapped "behind" and "must have" beside the title and ran seven facts into one grey sentence ("$11,500 of $20,000 · by 6/30/2027 · needs $1,189 a month; you put in $400 · in Ally savings").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one sentence first, worked by the Dashboard's rule (alerts' goalsBehind need, no new sum): "You are about $1,897 a month short of what 3 of your 4 goals need to be on time." (one goal: "... of what Emergency fund needs to be reached by 6/30/2027."; nothing going in: "Nothing goes into Car yet: it needs about $X a month ..."; none behind: "Every goal is on track: ..."; all reached: "You have reached all 2 goals."; no date: "Add a date to New sofa to see what it needs each month.", never "$0"), then what to do, "To close the gap, put more in, give a goal a later date or lower its amount.", and a link by the page's screen name, "See which goal to fund first on Goal prioritizer ›" (not "takes Prioritizer"); under it, quiet, what the sentence leaves out (a goal past its date, waiting its turn, paid from savings, with no amount). One tile, "Saved so far", and only once something is saved. A row: the name alone, its pills on their own line ("behind", "must have", "check account"), then "$11,500 of $20,000 by 6/30/2027" and "needs $1,392 a month; you put in $400" (F2's words), with rising prices and the account quiet under the bar; the cost link and "Edit ›" stay, the row opens its form.
Changed: modules/goals/goals/compute.js (goalsAnswer, added), view.js, README.md, module.test.mjs (three assertions on the removed tile and the old " · " row words, each with a one-line comment); tests/um-m1-goals-answer.test.mjs.
Rule: a page of goals opens with one sentence a person can repeat, worked by the rule other pages use for the same answer; a tile is only drawn where it adds to that sentence, never a bare count or a figure the reader must subtract; a list row's pills never sit beside the title, and its text is at most two short lines with detail quiet under the bar.

## 2026-11-26  How long to plan for and Healthcare before 65: the household's answer first (p7-longevity-jargon-length, p7-healthcare-intro, p7-hero-longtext)
Finding: How long to plan for gave a card per person ("Life expectancy 83", "1 in 10 reach 95", five bars, "Sex: not said / female / male", "Health") before "At least one of Pat and Lee", the figure the plan uses; Healthcare before 65 opened with "Before Medicare" and three sentences on the marketplace and the cliff, and only below said "In your plan no one needs marketplace coverage"; Healthcare had no filled button.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: How long to plan for keeps its hero and the filled "Plan to 2064 instead of 2062" (uf-f3 item 3), then "At least one of you", then "Each of you" with one shut part per adult ("Pat, 61 · 1 in 10 reach 95"); one adult sees their card at once; "Average lifespan / half live longer than this"; sex ("not given", female, male) and health under one quiet line on why they matter; a choice saves at once and its green line, in that person's part (kept open), names the page's new suggestion ("Saved: Lee's health is better than most. The page now suggests planning to 2065 (it said 2064)."); "Change ages on People ›" is filled when the hero has no button. Healthcare keeps the heading "Before Medicare" and makes the first sentence the answer: who needs cover, how many years and which, about what a year after the credit ("Fi needs health insurance for 15 years before Medicare (2026 to 2040): about $13,320 a year after the tax credit."), or the fifth pass's "no one needs it" sentence, or the shared needs block of the retirement pages; one filled button ("Which accounts to draw from ›" with years over the cliff, "Medicare at 65 ›", or "Compare what-ifs" for someone under 65 on a work plan); one sentence on the marketplace and the cliff sentence word for word after the answer, or inside "Premium and rules" when nobody needs the marketplace.
Changed: modules/retirement/longevity/view.js (savedWords, SEX_CHOICES, HEALTH_CHOICES added), module.test.mjs, README.md; modules/retirement/healthcare/view.js (coverWords, LEAD, MARKET added), README.md; tests/um-m6-answer-first.test.mjs; tests/first-view.known.json (Longevity's words, figures and boxes lowered; Healthcare's empty entry gone, under budget).
Rule: a page that has an answer for this household says it in the first sentence, before any explainer; a couple's figure comes before either person, and each person's detail is one tap away; a choice's green line names the answer as it now stands.

## 2026-11-26  Gifting opens on one sentence and the form (p10-05, p10-15)
Finding: at 320 px Gifting was a heading and a 14-line paragraph ("... Form 709 ... lifetime exemption ... school tuition ...") plus a 5-line grey 529 note: no box and no button on the first screen; at 390 px "Add gift" sat below the fold under six open boxes.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the first card is the heading and one sentence a person can act on, read from compute.js ("In 2026 each of you can give $19,000 to as many people as you like ($38,000 together), with no tax and no paperwork."); the gift tax return and lifetime exemption, school and medical bills and the 529 front-load moved word for word into a shut part "Bigger gifts and school bills · 3 rules". The empty form opens at To whom, Amount, Year and From, with "Add gift" at 822 px at 390 x 844; What (Money unless picked), the 529 tick and Notes wait under "More details (optional)", which a new gift's Money does not open by itself and a 529 spread over five years always opens when changed. With gifts on file the list leads, the form waits behind "+ Add another gift", and the rules card comes last.
Changed: modules/estate/gifting/view.js, module.test.mjs (S11; opening the part writes nothing), README.md; tests/um-m5-estate-forms.test.mjs; tests/first-view.known.json (Gifting's entry removed: within budget).
Rule: on Gifting the first card says the yearly amount in one sentence from compute.js; the bigger-gift rules are never in the first card, and "Add gift" stays on the first screen at 390 px while nothing is on file.

## 2026-11-26  Digital assets opens on the form, the steps one tap away (p10-10, p10-15)
Finding: on the empty page a "Start here" card with three numbered steps and a four-line tip sat between the heading and "What kind"; the page ran 1,617 px with no filled button on the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form comes right after the hero and asks What kind and Which one, then the filled "Add" (at 669 px at 390 x 844); How someone could get in (a new one is "No plan yet"), Who and "Notes (never a password)" wait under "More details (optional)". The chosen kind's tip is the help line under What kind and follows the choice (no line for Other). The three steps stay word for word in a shut row "Three things to do first" under the form. With accounts on file the list follows the counts and the form waits behind "+ Add another account".
Changed: modules/estate/digital/view.js, module.test.mjs ("simple first" re-pinned on purpose; opening the steps writes nothing), README.md; tests/um-m5-estate-forms.test.mjs; tests/first-view.known.json (empty words 170 -> 130).
Rule: on Digital assets nothing stands between the heading and What kind; a kind's tip lives under its box, never above the form.

## 2026-11-26  Expected inheritance: two short sentences and three boxes first (p10-05, p10-10)
Finding: the empty page opened on a 55-word hero (three sentences and a grey line) and a six-line form with In what form and Notes showing; the Add button was far down.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero is the heading and two short sentences ("Many people expect something from parents or relatives. Here you can see what it would change if it came, without putting it in your plan."); why not to count on it (care in later life, plans change, the page leaves it out of the plan) and "in today's dollars" wait in a shut part "Why not count on it · plan leaves it out". The form asks From, About how much and About when, then the filled "Add" (at 758 px at 390 x 844); In what form (Money or investments unless picked) and Notes wait under "More details (optional)".
Changed: modules/estate/inheritance/view.js, module.test.mjs (the page's parts re-pinned on purpose), README.md; tests/um-m5-estate-forms.test.mjs; tests/first-view.known.json (empty words 130 -> 110).
Rule: on Expected inheritance the hero is at most two short sentences; the advice not to count on it is one tap away, never lost.

## 2026-11-26  Holdings: the total once, the balance the plan counts, the line under the new row (p6-holdings-first-view, p6-holdings-add-errors)
Finding: Holdings said "$969,500 invested" and then a tile "Worth $969,500"; "Gain" broke "+$230,600" over two lines; "Paid / cost basis"; an account read "$151,050 in 4 holdings · Net worth balance $151,000" with no word on the difference; after an add the green line was at the top, out of view.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the tiles add up to the headline: "What you paid", "Gained so far" (or "Lost so far") with no sign so it stays on one line through ui.stat as it is, "In stocks"; the line under the headline no longer repeats them. An account far from its Net worth balance (over $500 and 2%) says on its card "Your plan counts this account at ..., its balance on Net worth; these holdings add up to ..." with "Change the balance on Net worth ›" (no one-tap save exists); a small gap says nothing. A failed add was already said at each box by the form kit (the reviewer's tap fell in the tap guard); a symbol of spaces or no account is now said at the box too. After an add or save the green line sits under that row, with "Pick its kind" when the kind is not known.
Changed: modules/investments/holdings/view.js, compute.js (new exports differs() and gapWarning(); the output of compute() unchanged), README, module.test.mjs (a comment), tests/um-m4-holdings.test.mjs.
Rule: a tile never repeats the headline; a page that shows two figures for one thing says which one the plan counts and where to change it; a save's green line goes where the saved row is.

## 2026-11-26  Withdrawal order: one answer, the givens in one quiet part (p8-withdrawal-order-three-notices)
Finding: the headline "Your order is the best one at the real tax rates" stood over three blue boxes, the first saying "Your plan works out tax at one flat rate, so the order changes nothing yet"; the best row's text touched its tinted edge and its pill "your plan, the best" wrapped.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: on a flat rate the headline is "The order changes nothing yet", the lede says what the real rates would show, and "Work out tax at the real rates" is the answer's one filled button (Use "..." outlined beside it); on the real rates a gap of $500 or less reads "The order you draw from hardly matters for you" with no row marked best; the spending and Social Security notes plus two standing facts are the shut part "What this assumes" with "N notes"; a note that says something is not counted stays in sight; the best row gets 12 px inside its tint and its pill its own line.
Changed: modules/retirement/withdrawal-order/view.js, module.test.mjs, README.md; tests/ul-l6-withdrawal-order.test.mjs; CHANGELOG.md.
Rule: a headline never says what the next sentence takes back; on a flat-rate plan no headline calls an order best; the order hardly matters only at the real rates and within $500; three facts in a row go in one fold, a reason to doubt a figure never does.

## 2026-11-26  Fees and Risk: the answer, then one sentence (p6-fees-headline, p6-hero-walls, p6-jargon)
Finding: Fees led with "Fees cost you about $205,346 over the plan" and six lines of eleven-million end balances, while the part a person could act on was "$13,571 more" at the end; with an advisor's fee typed that saving silently included dropping the advisor. Risk led with "A bad year could take about $158,684" and eight lines that said its four tiles again.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Fees' headline is the page's own comparison, named for what it drops: "Lower-cost funds could keep you about $13,571 more" ("... and no advisor's fee ...", "... and no trading fees ..."), then one sentence that says what it assumes and the whole cost: "That assumes every fund at 0.05% a year, what a broad index fund charges. Your fees take $519 a year now, about $205,346 over 37 years."; already low: "Your fees are already low" ("Your investments cost almost nothing to hold" only when they cost nothing); every fee unknown: "Your funds' yearly fees are not on file yet"; no tiles; the old line word for word under "How this is worked out  $205,346 in all"; "expense ratio" said as the yearly fee a fund takes. Risk: the figure, then "What you hold (90% stocks): a bad year is the kind that comes about one year in six; the worst on record, 1931, lost 40% ($386,090 of yours)."; three tiles (Average year, Ups and downs, Deepest fall); the old paragraph opens "How this is worked out".
Changed: modules/investments/fees/compute.js, view.js, README, module test; modules/investments/risk/view.js, README; tests/ul-l5-fees-risk.test.mjs.
Rule: A headline about money a person could keep is the code's comparison and names everything that comparison drops; the first card holds one fee rate and no figure the tiles or the headline already say.

## 2026-11-26  If something happens: "Ready to print" only when it is; Export shows only what can be downloaded (p12-12, p12-03)
Finding: If something happens to us said "Ready to print: 1 of 5 parts filled in" over a filled "Print the packet" while the rows read "no one listed yet", "0 of 14 found", "none yet"; Export on an empty plan said "There is nothing to export yet ..." and then listed every table, each "empty ... 6 columns Download CSV" with a dead button (2,394 px).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the packet is worth printing once "Who to call" and either "Where the papers are" or "Accounts, policies and bills" are filled in (someone to phone and a way to the money: what a family needs in the first days; compute.js readyOf). Until then the headline is "1 of 5 parts filled in", the filled button is the next part ("Start with who to call ›", else "Next: where the papers are ›") and an outlined "Print what is filled in so far" prints the same full sheet; once worth printing "Print the packet" is filled; "Ready to print: all 5 parts filled in" only with all five. Export lists only the lists with rows, each with an outlined "Download CSV" and no "N columns"; three or more empty lists wait shut under "Empty lists  5 lists" (an empty plan: the sentence, one filled "Add your accounts ›" to Net worth, and "What you could export later  11 lists" holding every list and the whole plan's JSON download); one or two are named in one quiet line.
Changed: modules/reports/if-something-happens/compute.js (readyOf, nextOf, headlineOf, ledeOf), view.js, README.md, module.test.mjs (pinned words); modules/reports/export/view.js, README.md, module.test.mjs; tests/ul-l4-packet-export.test.mjs; tests/first-view.known.json (Export's empty-plan words entry removed: 65, within the budget).
Rule: a page never says "ready" while parts are empty, and never draws a button that cannot be pressed; what is not there yet waits one quiet tap away, and the print of a partly filled packet is always there, outlined.

## 2026-11-26  What matters most names its figure, plain bars, one block when it cannot answer (p12-09, p12-16, p12-08)
Finding: the hero said "As it stands the plan can pay for about $6,220 a month of spending, after inflation, against the $2,550 it plans.", read as leave to spend more than twice as much; the bars were amber on one side and green on the other though the colours only meant lower and higher; with too little in the plan the page showed its own list and a filled button named "Will the money last?".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the figure named as Will the money last? names it, "If markets do as well as average, the most it can pay and still last is about $6,220 a month. That is a limit, not a target; you plan $2,550."; equal reads "just what you plan to spend: nothing to spare"; below is an amber notice "..., less than the $11,000 you plan to spend, so the money runs out in 2070 (age 80)."; a tie names both numbers in the headline, nothing that moves it keeps "None of these numbers changes the answer"; bars grey under the plan as it is and accent over it, ends "less · at 62: $5,210" and "more · at 70: $6,530"; the caption shortened to "Bars: the most a month at each setting. Line: the plan now."; the cannot-answer state is the retirement pages' block from modules/retirement/needs.js (one verb button, the three-line checklist).
Changed: modules/scenarios/sensitivity/view.js, compute.js (spendFit, tiedWith, `tied`: additions), module.test.mjs (two pinned sentences), README.md; tests/ul-l3-sensitivity.test.mjs, tests/ul-l3-words-back.mjs (wired into tests/worked-balance-invariance.test.mjs); tests/wording-verify.test.mjs (the pinned sentence and the needs block); tests/first-view.known.json (figures 19 to 18).
Rule: wherever the most a plan can pay a month appears it is named "if markets do as well as average, the most it can pay" with the person's own plan beside it and said as a limit, never a target, and as a warning when it is below the plan; bars that only mean lower and higher use a neutral shade and the accent, never green or amber.

## 2026-11-26  The Social Security row under the answer; the most, not a target (p8-projection-top-notice-above-answer)
Finding: p8-projection-top-notice-above-answer, p7-historical-notice-above-title, p8-monte-carlo-bare, p8-strategy-big-number-trap, p8-roth-use-this-one-labels, p8-strategy-rows-crowd-320: with Sam's Social Security missing, Chance the money lasts, If history repeated and How much to take out opened with a card above the title ("... so this page looks worse than it is", a filled "Add Social Security") over "100 of 100 ... Strong" and "70 of 70"; "100 of 100" stood without a caveat beside statuses "9 in 10" and "with a spreadsheet"; How much to take out led with "You could spend up to about $6,500 a month" to a couple who plan $2,780, and at 320 px the ways' names wrapped beside their amounts with "yours" dropped under them.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title and answer first and the missing figure as one row under the answer, built like Will the money last?'s (ss-notice.js ssLine, an addition): "Sam's Social Security is not counted yet." with "Add it ›" and a quiet "Sam won't get it" (saved with Undo), amber with "looks worse" only while the answer could get better, a calm line at 100 of 100 or every start year; "That is a good sign, not a promise." under 100 of 100; statuses "careful: 9 in 10" and "a file you can save" (titles unchanged); "You plan $2,780 a month. The money could bear up to about $6,500 a month ... : the most, not a target."; ways stacked name, amount, words under 480 px with "yours" held to the name. "Use this one" was checked: its green line and "Put it back: ..." show.
Changed: modules/retirement/ss-notice.js (ssLine, ssLineWords, SS_LINE_TONES added), modules/retirement/monte-carlo/view.js, modules/retirement/historical/view.js, modules/retirement/withdrawal-strategy/view.js, their READMEs, tests/ul-l2-ss-row.test.mjs
Rule: a missing figure is a row under the answer, never a card above the title, and has no filled button; it says "looks worse" only when the answer could get better; a larger figure than the plan's own is said after the plan's own, as the most, not a target.

## 2026-11-26  Pensions: counted once or twice, said with the new pension (p8-pension-double-count, p8-add-feedback-position)
Finding: the retired couple read "Already counted from the Income page: Sam's pension ($1,500 a month). Add it here too to see the choices." and after adding one only "County plan added." in a card under the list, with no word on whether the plan now counted the pension twice and no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the projection's own rule (incomePensions, imported) decides; the hero offers one outlined "Fill in Sam's pension" that fills the form with the Income page's person, name, amount and age (nothing written until "Add pension"); the green line after an add or save sits right under the pension's title with one Undo and says "It stands in for Sam's pension on the Income page, so the plan counts this pension once." or "The plan now counts two pensions for Sam ...: $39,600 a year together. If they are one pension, tap Edit and give this one the same name, Sam's pension."; while one person has both counted, an amber line in the totals card says so; different people or none on Income: nothing extra.
Changed: modules/retirement/pensions/compute.js (offers, twice, standsFor, savedLine, twiceLine, projectionPeople, incomeCount), view.js, README, module.test.mjs, tests/ul-l1-pensions.test.mjs.
Rule: a page that sits beside another page's figure for the same thing says, from the engine's own rule, whether the plan counts it once or twice; a save says it under the row it changed.

## 2026-11-26  Federal estimate asks before it says overdue; one idea under the headline (p9-overdue-on-nothing, p9-hero-density-everywhere, p9-federal-empty-folds)
Finding: a retired couple who typed no tax withheld and no payments read "$1,241 of tax is overdue now" over a 45-word sentence starting "You have not entered any tax withheld ...", while Estimated payments asked them first whether any tax was taken out: the two pages contradicted each other. Every headline carried 40 to 50 words under it, and with no income yet the page showed three rows that held nothing ("none typed", "standard is better", "2026") and a second, outlined button beside "Show my tax".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: on Estimated payments' own condition (its compute's asksFirst) the headline is its question, "Has any tax been taken out of your income this year?", with "A pension, an IRA withdrawal or a paycheck often has some taken out. Until we know, we can't say what is left to pay." and the chips "Yes, I'll type it" (opens "Figures the plan cannot see" at "Federal tax withheld so far", cursor in the box, nothing written) and "No, none" (saves what Estimated payments saves; green line "Saved: nothing withheld this year. $1,241 of tax is overdue now." with Undo); no filled button and no "overdue", "behind" or "late" while asking. Under every headline one idea of about 25 words ("You still owe about $11,898: $6,731 is overdue now, $3,577 is due by 1/15/2027, and the rest when you file."); the year's tax, what is paid, why a hold-back covers past quarters, what "about right" means and why separate returns settle apart open first under "How this is worked out". With no income: the pay box, one "Show my tax", a quiet "Or add all your income on the Income page ›" link and only "How this is worked out"; the form rows come back once something in them is set, after a save in them, or on a guide step.
Changed: modules/taxes/federal/view.js (answerFor's `more`, ASK_LEDE, the asking state, toBox, the empty-state parts and link), its README and module.test.mjs (the pinned overdue, due, hold-back, about-right and split sentences and the empty plan's parts); tests/uk-k6-federal-ask.test.mjs; tests/wording-left.test.mjs and tests/wording-review.test.mjs (the source pins of the two sentences moved on purpose).
Rule: a tax page never says overdue, behind or late on a withholding nobody typed: it asks the same question on the same condition as Estimated payments, and the two pages are drawn side by side in a test. Under a headline, one idea of about 25 words; the rest opens first under "How this is worked out". With no income yet, no rows that hold nothing.

## 2026-11-26  Help opens on the question; first steps count truthfully; Settings lists what this phone shows (p13-help-redesign, p13-help-done-false, p13-settings-pages-list)
Finding: Help opened with "How this app works", a checklist ("Start here: 1 of 7 done" / "Your plan has the basics"), "Every page" with a search box and a column of 14 topic cards, and "Questions people ask" about 2,600 px down; on an empty plan "Each debt's rate and payment" was ticked "Done." with no debt; Settings said "System 6 of 6 on" where Help said "System 4 pages".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Help's first card is "Help", one sentence ("Pick a question below, or type what you want to do."), the shared sentence on where the plan is kept (unchanged) and the search box, whose matches show under it; then "Questions people ask", each a row that opens its answer in place with one tap (found by find-in-page too); then one quiet part "Every page, by topic  18 topics" whose topics open to their pages; then the first steps, "First steps: 0 of 6 done" on an empty plan with "Each debt's rate and payment / No debts to fill in." marked with a dash, neither ticked nor counted, and "Your plan has the basics: every first step is done." in one line when all are done. Settings > Pages lists per topic the pages this phone can show, on or switched off, so its "N of M on" is Help's "N pages"; no computer or helper wording is added and the pills still appear only when a page was switched.
Changed: modules/system/help/view.js, compute.js (stepsToShow, debtAccounts, NONE_WHY added; startSteps and compute unchanged), module.test.mjs, README.md; modules/system/settings/view.js, compute.js (topicPages added), module.test.mjs, README.md; tests/uk-k5-help-settings.test.mjs; tests/ui-i1-where-kept.test.mjs and modules/system/methods/module.test.mjs (Help's new shape); tests/first-view.known.json (Help's words 310 to 190 on the empty plan, under budget with a plan).
Rule: Help leads with the questions; anything that lists pages lists and counts the pages this phone can show, the same way on every page; a step with nothing to do is neither done nor counted, and says so.

## 2026-11-26  Tax lots: the answer, one list, lots only where they matter (p6-tax-lots-redesign, p6-hero-walls, p6-jargon)
Finding: for a couple with a brokerage and four retirement funds Tax lots ran about 4,000 px and 666 words: a seven-line hero with "(this is called tax-loss harvesting)", a 28-word notice on funds "not split into lots" with a filled "Add the lots for BND", a six-line blue wash-sale notice, two lists showing the same funds ("Worth selling at a loss", "If you need cash, sell these first") with pills "long" / "short", then a card for every holding, retirement accounts included, each with "+ Add a lot".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero is the headline the page already works out, one sentence of about 25 words and one filled button chosen by what is missing, in every state (losses; only gains; no purchase typed; no taxable account; nothing invested, as before): "Selling at a loss could cut your tax by about $810" / "2 purchases are worth less than you paid: selling them counts $7,900 of losses against your tax. BND's purchases are not typed yet, so it counts as one." / "Add the lots for BND". Then one list, "Worth selling at a loss", each purchase "held over a year" or "held a year or less" and what was paid a share, with the 30-day rule in one line under it, amber only when a purchase in the plan cancels part of a loss. "If you need cash" (the order to sell in, without the rows already listed) and "The 30-day rule" (in full) are two more shut rows of the one parts card (five in all). Taxable funds keep their cards and "+ Add a lot" ("paid" for cost, "purchases not typed" for shares in no lot, "Each purchase is a lot: when you bought, the shares and what you paid" on the first card); funds in retirement accounts are one quiet card, "Accounts with no tax on selling", one line per account. About 2,300 px and 360 words.
Changed: modules/investments/tax-lots/view.js and compute.js (headline, pageState, cashRows, heldWords, sharesText, needLots, washTripped, SHELTERED, WASH_SHORT, WASH_FULL, all added; compute() unchanged); its README and module.test.mjs (the two new rows in the parts lists); tests/uk-k3-tax-lots.test.mjs; tests/uk-k3-words-back.mjs wired into modules/investments/crypto/module.test.mjs.
Rule: a tax page lists each thing once, in the order a person acts on it; a second ordering of the same rows is one tap away and repeats no row. Records are typed only where they change the answer; the rest is one quiet line that says why none is needed.

## 2026-11-26  Long-term care, Disability and Estate tax lead with the answer (p10-04, p10-14, p10-15, p10-16)
Finding: Long-term care opened with "Care in later life", the odds and a cost table, its "Your plan can pay for it and still last." about 1,700 px down; Disability opened with a loose grey line and a card per earner, no combined answer; Estate tax opened with a legal paragraph and the tiles "Your estate today" and "Room under the exemption $29,712,900", its answer in small grey text; none had a filled button on the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each opens as Life insurance needs does, a headline that is the verdict worked out by the page's own compute (answerOf), one line of figures (one per adult for two), one filled button for the next step ("Change the care to plan for", "Add a care policy you have", "Add a disability policy", "Check my beneficiaries ›"); Long-term care shows its question "Could your savings pay for care?" while the answer is worked out, when it could not be, and when the plan has too little or nothing saved; Estate tax's tiles say "Your estate today" and "Tax starts at $30,000,000" (or "Tax owed today") and stack on a phone; the odds, cost table, law and working, each adult's detail and the policy terms are shut parts of core/ui/more.js. No figure changes.
Changed: modules/insurance/ltc, modules/insurance/disability, modules/estate/estate-tax (view, compute answerOf, tests, README); tests/uk-k2-answer-first.test.mjs; tests/sweep-x3.test.mjs (the title); tests/first-view.known.json (three entries gone, now within budget).
Rule: A page whose job is a verdict opens with that verdict as its headline, computed by its own compute, with the question in its place while there is none; statistics, tables and the law go below it, shut.

## 2026-11-26  Capital gains: a save says the new tax beside its sale (p9-cg-after-add, p9-hero-density-everywhere, p9-notice-wording-help)
Finding: after Add sale the green line said only "Sale added." at the foot of "How the rates work", with the changed headline "Your sales add about $1,560 of tax in 2026" out of sight above; the first card ran to 45 words plus 40 in grey; hints said "Schedule D" and "3.8% surtax".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the green line names the sale and what the year's sales now add in tax, worked from the plan as saved so it is the headline's figure ("Sale added. Your first this year: Index fund, a $10,000 long-term gain. Your 2026 sale now adds about $1,560 of tax."; a loss, a loss carried over, several sales, a change and a removal each say theirs), with one Undo; it stands right under the row it names, between two runs of the list, so the shell brings that row under the top bar, and the page asks for the row and line together on screen (at 320 px the line alone was). The first card is the headline and one idea of about 25 words; the rates paragraph and the four notes went into one shut "How this is worked out · 0, 15 or 20%". "Schedule D, the form that lists sales"; "An extra 3.8% tax on investment income".
Changed: modules/taxes/capital-gains/view.js (taxWords, saleWords, savedLine), README.md; tests/uk-k4-capital-gains.test.mjs; tests/first-view.known.json (capital gains' words and figures lowered).
Rule: on Capital gains a save's line says the year's tax in the headline's own words and figure, under the row it is about; how the rates work is never in the first card.

## 2026-11-26  Assumptions opens with its answer in one sentence (p13-assump-banner, p13-assump-answer, p13-assump-fold-label, p13-assump-pct-hint, p13-assump-help-links)
Finding: Assumptions opened with an amber 25-word notice that explained how saving marks the numbers reviewed, a tile "0 Changed from defaults / all defaults", a tile "Stocks after inflation 3.9% / bonds 1.0%, cash -1.0%" and the small print "Percentages are typed as plain numbers: 7 means 7% a year."; under the part a note "Save keeps these two numbers. To look the rest over ... open All the numbers first."; defaults read "3.0%" beside a box reading "3"; inside "All the numbers" one box's help touched the next label.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero's lede is one sentence from the plan's numbers, "The plan takes prices to rise 3% a year and stocks to grow 7%. After rising prices, stocks gain about 3.9% a year and cash loses about 1%." (plus "n of the 10 numbers are your own." when any are), then "Ours are middle-of-the-road figures; change any you want to try."; both tiles and the percent hint are gone (bonds stay in the part: the first view keeps its figure count). The owner's review notice stays (F2) as one sentence, "You have not looked the other numbers over yet." or "You last looked these numbers over on <date>, more than a year ago.", with an outlined "Open all the numbers" that only opens the part; "Looked over on <date>." in green otherwise. The reviewer's "remove the notice" and "mark reviewed on opening" were not taken (the owner's notice; opening never changes the plan). The button keeps saying what it will do ("Save" shut, "Save and mark as reviewed" open) and the green line which happened; the note under the part is gone. Defaults read "Default: 3%"; boxes in the part have 16 px between help and the next label; the shut row keeps "8 more, 1 changed". "All the numbers", "Health costs rise" and "Where these numbers come from" are kept as they were.
Changed: modules/system/assumptions/view.js, compute.js (pctPlain, afterPricesWords, assumptionsSentence, added), README.md, module.test.mjs (three pinned lines of the removed notes, one new test); tests/uk-k1-assumptions.test.mjs.
Rule: a page of settings that move the answer opens with the answer they give in one sentence a person can repeat; a return after prices is said as "gains" or "loses about x%", never with a minus sign; a status notice is one sentence and its tap, never a lesson on what a button does.

## 2026-11-26  Reports lead with the answer (p12-04, p12-08, p12-10, p12-17)
Finding: Plan summary and Retirement report opened with a filled "Print or save as PDF" and one paragraph of about 70 words; the Tax report told a retired couple "Your next dollar of regular income is taxed at 19%; $6,410 more taxable income fits in the 10% bracket before 12% starts", which reads as a contradiction, and said "Adjusted gross income" bare; a plan too empty for a report got a button named only "People" or "Federal estimate".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each of the three reports opens with one card before the sheet: a headline that is the answer, worked from the same compute as the sheet ("Your money lasts to 2062 and leaves about $1,128,000, if our guesses hold"; for the Tax report the year's tax and what is left to pay or comes back), a short version of three or four lines under 20 words holding every figure of the old paragraph, then "Print or save as PDF", the one filled button (a way on such as "Add what you own ›" stays outlined beside it). The print row moved into each page's own view (report-kit.js unchanged, as If something happens does it); the sheet keeps its opening paragraph and every section for paper and hides that paragraph on screen only. The Tax report gives the reason whenever the next dollar costs more than its bracket, in Bracket explorer's words ("more than the bracket: benefits or gains get pulled along", or the child care credit's), with the room left and no promised rate after it; the walk says "Income after adjustments · what the tax forms call adjusted gross income". A report that cannot be drawn yet shows a checklist and one verb button: Retirement report the shared needs block (modules/retirement/needs.js), Plan summary "Add who is in the plan ›" (People) and the needs block, outlined, while only the retirement answer waits, Tax report "Add what comes in ›" (Income).
Changed: modules/reports/plan-summary/view.js, modules/reports/retirement/view.js, modules/reports/tax/view.js and compute.js (thisYear.careMoves, added); their READMEs; tests/uj-j2-reports-answer.test.mjs; tests/wording-verify.test.mjs (the Retirement report moved to the needs-block list).
Rule: a report opens with its answer in one line, then a short version of a few lines, then printing; the sheet keeps everything for paper. A next dollar above its bracket always says why, never which rate comes after.

## 2026-11-26  Estimated payments: what to pay and by when first (p9-estimated-hero, p9-hero-density-everywhere, p9-record-shape)
Finding: for a family on a paycheck Estimated payments opened "Raise your withholding: about $3,781 more this year" over 75 words on how the IRS counts tax from pay, a grey 50-word paragraph of the year's figures and a second way to pay, then two notices, with the payments two screens down; a freelancer who typed $4,000 once read "$1,333 paid" under three quarters.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the headline and one sentence of about 25 words per case say what to do and by when ("About $3,781 more tax to cover this year" / "Easiest: have it taken from your pay before December 31; that counts for the quarters already past too. Or pay $2,836 now and $945 by 1/15/2027."; "Pay $1,241 now for the quarters already past, then $414 by 1/15/2027: $1,655 in all for 2026."; "Pay it by then to stay clear of the penalty; ..."; the IRA hold-back "Ask the firm that holds your IRA to hold it back ..."), keeping the cheaper way the code found (more from pay, the filled "Work out the W-4 change") instead of the reviewer's "Pay $945 by January 15, 2027"; the case logic is unchanged and the question, its chips, "Saved: nothing withheld this year." with Undo and "You said no tax was taken out. Change" stand. The year's figures, the 90% rule, why pay counts as paid evenly and the four numbers are said once in the shut "How this is worked out" (status "90% of this year"), which takes the place of "4 more numbers" so the page keeps five parts. The two info notices stay in sight (one says withholding is our estimate, R9 row 5; one names a cheaper safe amount, R9 row 6); what they repeated in the hero is gone. The payments card says "You have paid $4,000 so far." once; a quarter's row has date, amount and status only. The question's condition moved unchanged into compute's asksFirst(plan, d) for the Federal estimate.
Changed: modules/taxes/estimated/compute.js (asksFirst), view.js (ledeOf, whyOf, the hero, the rows, the why part), README, module.test.mjs; tests/uj-j1-estimated.test.mjs; tests/uc-c3-empty-pages.test.mjs and tests/wording-left.test.mjs (pinned words moved); tests/first-view.known.json (260 words, 15 figures down to 170 words).
Rule: an answer page's first card is the headline and about 25 words of what to do and by when, the recommended way as the filled button and the other way in words; why the amount is what it is lives once in "How this is worked out"; a row never shows a share of a sum nobody paid that way.

## 2026-11-26  ui-i3: Backtest opens on one sentence and the picture (p6-backtest-redesign)
Finding: Backtest opened on "$10,000 in 1928 became $39,896,571 by 2025", then a six-line paragraph of statistics for both mixes ("8.8% a year, the worst year -31% (1931), the deepest fall 47% from 1928, back to its old level by 1936. 60 / 40 ... ended at $25,707,248 ..."), a five-line notice about the S&P 500 and REITs, and three rows of chips (first mix, compared with, starting in) plus two dollar chips, all before the chart; the page was 1,784 px on a 390 px phone.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the first line is one sentence from the page's own figures, rounded for a sentence, with what was put in and over how many years beside the big figure ("With your plan's mix, $10,000 put in once in 1928 grew to $39.9 million over the 98 years to 2025; in its worst year, 1931, it lost 31%."), set one size down from a headline so it reads in four or five lines; a small line says which dollars and that the past is no forecast; then the growth picture; then three figures through ui.stat ("Growth a year, on average" with the second mix's rate under it, "Deepest fall" with its years, "60 / 40 ended at"). The first mix's chips and their one-line answer stay in sight in "Which mixes"; the second mix, the start year and the dollars moved into one shut part, "More ways to compare" (a second "own" part, so named in four words; "More options" is a title R24 forbids), which reads "60 / 40 · from 1928" and "N set by you" once a choice differs from the usual one, and is drawn open again after a tap inside. The before-1928 notice stays in sight, under the answer; the S&P 500 note went under "9 more numbers" beside the sources. A plan with no mix of its own adds what to do first ("Set the mix you aim for ›", 44 px); a plan with no account shows no tiles. compute.js and every figure are unchanged; the chips do what they did.
Changed: modules/investments/backtest/view.js, README, module.test.mjs (the parts list now starts with the new part); tests/ui-i3-backtest-first-view.test.mjs; tests/first-view.known.json (220 words and 17 figures to 180 and 12; empty plan 160 and 8); CHANGELOG.md.
Rule: a page that turns a small sum into a very large one says the large figure only with what was put in and over how long, rounded in the sentence (the exact figure one tap away); a page of comparisons keeps in sight the one choice most people change and folds the rest behind a part whose status says when one is not the usual.

## 2026-11-26  i2: Health plan compare answers first (p10-03)
Finding: Health plan compare opened on an empty page with a 60-word intro titled "Which health plan?", then "Your coverage and your bills" already open with its own outlined "Save coverage and bills" button and an HSA note, then a seven-box "Add a plan" form: two forms and an open fold before any answer, two Save buttons, 1,952 px; with plans the answer was a tile "Cheapest for your usual year" under no headline.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the first card is the answer in words: "Which health plan costs you least?" with "Type the numbers from each plan's summary of benefits; we add up a quiet, a usual and a bad year." while there is none; "Gold PPO: about $9,480 in a usual year" with one plan; "Bronze HSA plan costs you least" / "About $893 a year less than Silver HMO in a usual year, with $6,000 of bills." with two or more; "<a> and <b> cost about the same" for a tie; then "Its usual year" and "Its worst year". The add form is open only on an empty list, else behind the outlined "+ Add another plan". The coverage and the bills went into a shut part titled "The figures" (the vocabulary's title for a page's inputs; the part check allows a named title only for a second "own" part, so the reviewer's "Your coverage and your bills" could not stay as the title) with the status "just you · $5,000"; its boxes save as they are left (the choice at once, the bills on leaving the box or on Return), never per keystroke, and the part opens after the save saying "Saved: you and your family, about $9,000 of bills a year."; its Save button is gone. "More on this" became the questions it answers. The top bar keeps "Health plan compare" (the owner's to choose); no figure changed.
Changed: modules/insurance/health/view.js, README, module.test.mjs; tests/ui-i2-health.test.mjs.
Rule: a compare page says the winner and by how much as its headline, from its own figures, in every state (none, one, a tie); settings a page needs but rarely changes sit in one shut part that says what they hold in its status and saves as each box is left, with no Save of its own.

## 2026-11-26  Where the plan is kept: one sentence on Help, Backups and Settings (p13-where-kept)
Finding: three pages said three things about where the plan lives: Help's first card "kept on your own computer" on every device and its question "On this device, in this browser." (or "In one file on the computer that runs the app"), Backups' intro "your computer first keeps a copy" on a phone that has no computer, Settings "Keep a copy anywhere." and, folded, "saved in this browser only" / "Your plan is saved on your PC"; on a phone the owner could not tell whether the phone, the computer or both hold the plan.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one sentence in modules/system/help/where.js, said as it is for this device: "This device keeps your plan." while no computer keeps it (the web address on a phone, or the computer not answering), "Your own computer keeps your plan; this device keeps a copy." while one does (store.backend() "server"). Help's first card "Your whole financial plan in one place. <sentence> Each page answers ..."; "Where is my plan kept?" starts with it in both views ("It is kept in this browser only, so another browser or phone does not see it." with no computer); Backups' intro says it before what the copies are ("Earlier copies are kept only by your own computer, while this device is connected to it." with none) and its "Not connected" card no longer repeats it; Settings says it in Your data in place of "Keep a copy anywhere." and at the end of PC connection, which now opens "Once connected, your plan is saved on your PC". The reviewer's "If you also run the app on your computer, a second copy is kept there" was not used: a computer running the app on its own keeps a different plan, not a copy of this one. "This device", not "this phone": the page cannot tell a phone from a laptop. No button renamed, removed or moved; every "Owner chose:" line of Help and Settings stands.
Changed: modules/system/help/where.js (new), help/compute.js (the question's answer from where.js), help/view.js, backups/view.js, settings/view.js, the three READMEs; tests/ui-i1-where-kept.test.mjs, tests/ui-i1-words-back.mjs (wired into tests/ud-d1-invariance and tests/worked-balance-invariance); two tests that pinned Backups' old lede.
Rule: where the plan is kept is said from help/where.js only, and only as it is for this device: "this device" when it keeps the plan alone, "your own computer" only while the computer keeps it; never a copy that does not exist.

## 2026-11-26  uh-h4: Side income, the answer first and one box before twelve (p5-side-income-open-12)
Finding: Side income (career/side-income) opened for the invented family on twelve month boxes under "The last 12 months" before any answer (2,570 px tall); the hero said "type what came in each of the last 12 months" and used "lean ones" and "savings buffer"; a later fix had folded the boxes shut behind a filled "Type the last 12 months", but the page still had no quick way and no answer line first.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: once months give an answer, the page's first line is the month to plan with in plain words ("Count on $600 a month.", the sum when there are several, "Do not count on it every month." when more than 1 month in 4 brought nothing), then one sentence of why ("Pay that jumps around is safer to plan at a low month. At least that came in during 12 of the 12 months typed."), and a single side income's card no longer repeats the "Count on" tile; with nothing typed the hero is one sentence of what to do first, never zeros, and the card asks "How does it come in?" with two chips ("About the same each month", chosen to start, and "Up and down") and one box, "A usual month", whose "Use it for each month" (the one filled button) writes that amount into each of the twelve months the page already reads (sameEachMonth through saveMonths; no new field), confirms in the card ("Weekend photography: $600 put in each of the last 12 months. Change any month under "The last 12 months".") with Undo; "Up and down" asks for the months themselves (only they show how low a month gets) with an outlined "Type each month" that opens the twelve boxes. The boxes stay one part, its pinned title "The last 12 months" kept, its status now "none typed" / "N months typed".
Changed: modules/career/side-income/view.js (hero, quickWay, quick, part status), compute.js (sameEachMonth, pure; compute() unchanged), README.md, module.test.mjs (S11 pins the new words); tests/uh-h4-side-income.test.mjs, tests/uh-h4-invariance.json (compute() digests from 94c4294 over every invented household as it is, with uneven months and with the quick way's months: no figure moved).
Rule: a page whose answer rests on many typed figures offers one quick figure first and keeps the many one tap away; the quick way writes only what the long way would have written had each box been typed alike, says so where it was saved, and can be undone; once there is an answer it is the page's first line, in words a person says ("Count on $600 a month."), before any tile or picture.

## 2026-11-26  uh-h3: Year by year, the answer first and five short years (p7-cashflow-wall)
Finding: Year by year opened with "37 years, from 2026 to 2062. The money lasts to the end. Over the whole plan: $2,014,080 of guaranteed income, $761,923 taken from savings, $113,446 of tax on withdrawals.", then two select boxes, then about 37 run-on rows ("$34,729 spent ($5,231 health insurance) · $40,000 guaranteed income (Lee's pay) · $0 from savings · $0 tax"): 4,793 px, twelve screens, for the invented Pat and Lee; the count of years did not match the list, which starts at retirement.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero is the page's answer in words from its own figures ("The money lasts to 2062, when Pat is 97 and Lee is 95. You take $761,923 from savings in all."; runs out: "The money runs out in 2067, when you are 65."; not known yet: the projection's own sentence), the totals moved under the years; the two choices behind one quiet row "Change the view" (a part of core/ui/more.js, kind "item", with a sentence on what the dollars mean, its status naming a choice that differs: "each year's dollars", "every year", "2 changed"); on a phone each year is two lines (the year, ages and what is left; "Spending $34,729 · Income $40,000 · From savings $2,928 · Tax $1,200" with the $0 pieces left out), the first five years shown and the rest behind "28 more years · to 2062", a changed, open, just-saved or red short year kept in sight, listed right after the first five; what the short line leaves out (health insurance, income by name, the amount the law requires) is said first when the year is tapped; Change this year, its mark, Remove and Undo unchanged; the wide table keeps every year. The fold is titled "28 more years", not "All years", because the first-view check allows only the vocabulary's titles.
Changed: modules/retirement/cash-flow/view.js (headWords, whenWords, totalsWords, yearLine, yearDetail, viewStatus, FIRST_YEARS), its README and module.test.mjs; tests/uh-h3-cash-flow.test.mjs, tests/uh-h3-words-back.mjs (wired into the y2 invariance and tests/year-change-invariance.test.mjs), tests/sweep-x3.test.mjs (headline words). Pat and Lee: 4,793 px to 1,072 px at 390 px.
Rule: a ledger page opens with its answer in a sentence and a handful of short rows; every row is two lines at most on a phone and leaves out its $0 pieces; the rest of the rows is one tap away, but a row that carries a change, a green line or a red alarm is never folded; view choices that change no figure sit behind one quiet row that says when one differs from the usual.

## 2026-11-26  uh-h1: Roth conversions, the answer in one sentence and the givens one tap away (p8-roth-first-view-dense)
Finding: Roth conversions opened on "Move about $183,600 to a Roth in 2026." and a 30-word sentence ("Each move is taxed at no more than 22%, or a little more in years it also raises the tax on your investment earnings, and leaves about $18,261 more at the end, after tax."), a small line on today's dollars and the plan's flat 15%, then two blue boxes (spending as today, Social Security already paid) and a card that again said what a Roth conversion is; the choices began near 1,700 px on a phone.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the answer as one sentence from the page's own figures ("Moving about $183,600 to a Roth in 2026 would leave you about $18,261 better off at the end, after tax."), one short line that says what a Roth is ("You pay tax on each move now, at no more than 22% (a little more in some years), and never again."), and the existing filled button unchanged ("Move money up to the 22% tax rate", not the reviewer's "Use this plan", so the guide and the confirmation keep their words); the choices card right after; the givens in one shut item "What this assumes" with "N notes" after the choices (the reviewer's "What this assumes (2)"; kind item, as "What we're counting on" on Your plan, because the vocabulary has no reading-part title for it); "Your plan already does this." when the plan uses the best rate; a projection note that says something is not counted stays a notice in sight; the card's Roth sentence only where the answer has not said it. The reviewer's separate "What is a Roth conversion?" fold was not added: the short line under the answer says it where it is first met.
Changed: modules/retirement/roth-conversions/view.js, its README.md and module.test.mjs (four parts, the new words); tests/pages-followup-b.test.mjs (where the first screen says what a Roth is); tests/first-view.known.json (roth-conversions 310 words and 22 figures down to 230 and 20); new tests/uh-h1-roth-first-view.test.mjs; CHANGELOG.md.
Rule: a page's givens (today's dollars, a flat rate, notes the projection carries) go in one shut part named for what it holds, after the choices; a note that says something is missing or not counted stays in sight; what a word means is said once, where it is first met.

## 2026-11-26  uh-h2: Three buckets says its answer first, no buckets or years of $0 (p7-buckets-zeros)
Finding: Three buckets opened on "When you retire (2030): $602,700", then "Cash ... $0 0%", "Bonds ... $5,500 1%", "Stocks ... 99%", "The buckets leave 99% in stocks; your plan assumes 50% in retirement." and ten rows of withdrawals that were mostly "$0"; for the retired couple, every figure was $0 except stocks at 100%. The answer to "do I need buckets?" ("not yet, your income covers your spending") appeared nowhere.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the hero's line is the answer, one written sentence per case (buckets/compute.js answerOf, a pure helper reading compute()'s output; view.js answerWords): "Keep about $133,200 in cash for 2055 and 2056 and $248,700 in bonds for 2057 to 2064, so a fall in stocks never makes you sell low; the other $851,800 can stay in stocks."; "What comes in each year (Social Security, pensions, any pay) covers almost all your spending from 2030 to 2039, so you need almost nothing in cash or bonds: about $5,500 in all." (and "... all your spending ..., so you need nothing in cash or bonds for now"); savings too small, no retirement years, nothing saved (the shared "we can't say yet" with Add what you own) and not ready (the shared checklist) each get their own sentence. An empty bucket reads "none needed" (stocks "none left"); the share line reads "Your plan assumes 50% of your savings in stocks in retirement; these buckets would leave 99% there." with a reason. The withdrawals moved into "How this is worked out" (status "2 years need money" or "none needed"), listing only the years with money plus "The other 8 years need nothing from savings: what comes in covers the spending."; the years setting became the part "Set my own numbers". The title "10 years of withdrawals" was not used because the first-view check allows only its fixed titles.
Changed: modules/retirement/buckets/compute.js (answerOf, SMALL_NEED), view.js (answerWords, shareWords, zeroYearsWords, yearsWords, parts), README.md, module.test.mjs (answerOf, S11); tests/uh-h2-buckets.test.mjs; tests/first-view.known.json (buckets entry lowered to 210 words, 12 figures).
Rule: an answer page's first line answers its question in every state, built from the page's own figures; a zero is said in words ("none needed", "need nothing"), never as "$0" in a figure column or a row; a list whose rows are mostly zero lists only the rows with money and says in one line how many need nothing.

## 2026-11-26  ug-g2: Withholding check says what to do first (p9-withholding-hero-wall)
Finding: Withholding check's first card was a wall of about 110 words with form jargon and three buttons: for the invented family "2026: about $14,723 of federal tax, $1,017 of it self-employment tax on business income; the paychecks take out about $9,470 over the year. Ask for $2,627 more per paycheck on Ana's W-4 (Step 4(c), "extra withholding") for the 2 paychecks left this year; that clears it. In January 2027, change the extra to about $203 a paycheck: a W-4 stays until you change it.", two grey paragraphs, then "Get a new W-4 form", "Type your pay stub figure" and "Print what to write"; at 320 px the card filled the whole screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with one return the headline is the change to ask for ("Ask Ana's work to take out $2,627 more per paycheck"; a pension "Ask your pension payer to take out $X more per payment"; a refund "Ana could take home about $X more per paycheck"), at most two short lines ("Two paychecks are left this year." / "In January, lower it to about $203 a paycheck."), then the filled form button and "Print what to write" outlined, then three figures through ui.stat: "Tax for the year", "Taken out by December" (its sub "our estimate from your pay" keeps the reason to doubt in sight) and "Still to pay in April" / "Back in April" ("if nothing changes"). The worked-out-from-pay line, the form's name said once in plain words with its step ("The form your work uses to set this is called a W-4. On a new one, the extra goes in Step 4(c), ..."), the form button's note and "Type your pay stub figure" moved into a shut part "Make this exact", first in the parts card. About right, a bill with no paycheck left, nothing typed, no income, unsplit partners and two returns keep their own true headline; with no change to make the few words stay in the first card (a part must be worth a tap). The guide's pinned "What a paycheck withholds" part, the penalty line (an alarm), the print sheet and compute.js are unchanged; the green line after a save still names the April answer (R7).
Changed: modules/taxes/withholding/view.js, README; modules/taxes/withholding/module.test.mjs and tests/guess-estimates.test.mjs (pinned words), tests/first-view.known.json (the page's entry is gone: within the budget), tests/ug-g2-withholding-hero.test.mjs.
Rule: an answer page whose answer is an action says the action as its headline in words a person can say to someone else (who to ask, how much, how often); the form's name and its line numbers are said once, in plain words, where the person fills it in, never in the headline; figures the answer rests on are shown as figures with plain labels, not inside a sentence, and the reason to doubt one stays beside it.

## 2026-11-26  ug-g1: Which account a bank file is from (p11-import-account-guess)
Finding: On Import, once a bank file was chosen, "Which account is this file from?" already stood on the plan's first account ("Chase checking") and also offered a 401(k), a Roth IRA, the brokerage, the mortgage and the car loan, so a card's file read in with one tap landed on checking; Read a statement had the same list, and Check a statement offered "Ally savings (0 transactions)" and "Ana's 401(k) (0 transactions)".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one list for all three pages (import/compute.js bankFileAccounts: checking, savings, cash and cards, plus any account that already holds transactions, whatever its kind); with one such account it is chosen and said ("This goes to Chase checking, your only bank or card account."); with several the box starts on "Pick the account" and "Import 10 transactions" (on Read a statement, "Read the statement") stays plainly off with "Pick the account first" beside it; a file whose name (or the lines above its rows) names exactly one of them by the account's own words is put there and said as a guess under the box ("This looks like your Visa card file."), the box right there to change it, and two or no names make no guess; Check a statement lists only accounts with transactions and, with none, keeps its plain first step that leads to Import. The columns fold, "Choose the file" with the name beside it, "Choose a PDF or picture" and "Take a photo" stay as the owner chose (2026-09-15, 2026-09-16).
Changed: modules/transactions/import/compute.js (bankFileAccounts, guessFileAccount, nameWords, headLines, guessWords, pickAccountWords, pickAccountLabel), import/view.js, statements/view.js, reconcile/view.js, their READMEs; tests/ug-g1-account-pick.test.mjs, tests/ug-g1-import-invariance.test.mjs.
Rule: a page never files money under an account the person did not choose or see named: with more than one possible account nothing starts picked unless the page says why (the only one, the file's own name, where it went last time, the account the page was opened for), and the action stays off with what to do beside it; which accounts a bank file can belong to is decided in one place, and an account that already holds a person's lines is never hidden from that list.

## 2026-11-26  uf-f3 item 1: Forecast counts a regular payment once, as Bills does (b2 re-check, e2 recheck P3 note, f3 critic P4)
Finding: for the invented family with a bank file, Forecast listed the typed "Streaming" ($48) beside the bank's Streamwell ($15.99) and Ironworks Gym ($39), which Bills calls 'Maybe part of "Streaming"' and leaves out; and its own word test found "water" inside "Tidewater", so it counted Tidewater Power ($62) in place of the typed "Electric, water, gas" ($260) that Bills counts (Bills said "3 more charges", Forecast 2).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Forecast asks Bills' own pairing for every outgoing charge (recurring/compute.js inPlan, billsOf and the maybe test mayHoldOf / kindRowsOf): a charge stands for a typed bill or a loan payment only when Bills pairs them, a charge Bills calls maybe part of a typed line is left out beside it, any other is a bill of its own; Forecast's own word and same-money tests stay for income only. The charges left out are named in one quiet line under the day list ('Left out: Streamwell $15.99 and Ironworks Gym $39 a month, which may already be in "Streaming"; Tidewater Power $62 a month, which may already be in "Electric, water, gas". Settle them on Bills ›'), and Bills' "Next due" names only a bill Bills counts.
Changed: modules/cashflow/forecast (compute, view, README), modules/cashflow/recurring (compute exports, view uses them, next due). Family: 90-day spending $16,299.97 -> $16,729.00, lowest day $11,242 (Dec 12) -> $11,037 (Dec 6), and both pages say 3 charges are left out. Every other invented household with a bank charge Bills pairs differently moves the same way (the three invented regular charges beside a typed line of their kind, the single adult and the student whose lines Bills pairs by amount, and the card-gap fixture, $22,885 -> $16,124 over 90 days).
Rule: two pages that count the same payments ask the same function; a figure on one page never counts a payment the other page says is already inside a line, nor drops a line the other page counts; a payment left out of a figure is named where the figure is read, not only in How this is worked out.

## 2026-11-26  uf-f3 item 2: Order of returns (p8-seq-contradicts)
Finding: "Worst years first" ended highest ($980,116) under an intro saying bad early years hurt.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title is a question every household can open the page with ("Does the order of good and bad years matter?"); the lede comes from the page's own three runs, ranked by whether each lasts, the age it runs out and what is left: all run out within two years ("Your savings run out at about 66 whichever order ... The order is not what decides it"), some run out (each order's ending with its age: "With the bad years first, your savings run out at 77; in the order they really came, at 87; with the good years first, about $3.8 million is left."), all last and close ("hardly changes"), all last and bad years first no lower ("do not lower where you end up"), all last and bad years first lower (the drop first: "less than half as much"). Amounts rounded in the sentence; the runs, one tap away under How this is worked out, keep the exact figures.
Changed: modules/retirement/sequence-risk/view.js, README.
Rule: a page's first sentence is true to its own numbers for every household; a run that runs out is compared by the age it runs out, never as one ending with all the others; a general lesson the household's figures do not show is said as general, never as theirs.

## 2026-11-26  uf-f3 item 3: Longevity (p7-longevity-contradict)
Finding: "about 100 (Ruth's age)" beside Ruth's own 1 in 10 age of 96, and cards saying "the plan runs to 100" and "90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Plan for the money to last until Ruth would be about 100, in 2054: by then the chance that either of you is still alive is 1 in 10 or less." and the plan's end once, with how far off it is ("Your plan runs to 2062 now, 2 years short of that."), the filled "Plan to 2064 instead of 2062" right under it; the cards' "1 in 10 reach" tile has no caption.
Changed: modules/retirement/longevity/view.js, README.
Rule: a fact about the whole plan (where it ends) is said once, at the top, never per person; the tap that follows the advice stands beside the advice.

## 2026-11-26  uf-f3 item 4: Financial independence (p7-fire-patlee-headline)
Finding: "Pat could stop work now" beside "with Lee stopping at 65", a blank band of about 100 px, an 80-word paragraph.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title carries the condition ("Pat could stop work now if Lee works until 65"); two short lines ("You have about $556,100 today, savings and investments together." / a later stop "Robin would have about $384,800 by 2036, in today's dollars."; what Social Security pays); How this is worked out as a quiet row (with what is not counted and the spending-rule note). While the careful answer is worked out only the title and the sentence are drawn; the lines under them, the two buttons and the quiet rows come with the answer (critic fix P6: letting a held height go moved the filled button 44 to 76 px).
Changed: modules/retirement/fire/view.js, README.
Rule: a title says "now" for a household only when it is true for everyone in it, and names who must keep working as a condition ("if"); while a figure is worked out after the first paint, nothing a thumb aims at is drawn under it, so nothing moves when it lands and no blank band stays.

## 2026-11-26  uf-f3 item 5: Performance (p6-perf-headline)
Finding: "+15.0% a year" is about one account holding 16% of the money, but reads as all of it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when only some accounts are measured, the title names them ("Brokerage: +15.0% a year") and the first line says how much of the whole they hold and what the others need, with the button that fixes it, in one block ("Only Brokerage is measured: it holds 16% of your investments; your other 3 accounts need one more saved balance." [Save today's totals on Net worth]); the notice that said the same under it is not drawn; the tile reads "Brokerage earned"; "You earned" shows only when it differs by a point or more.
Changed: modules/investments/performance/words.js, view.js, README.
Rule: a headline figure about part of the money names that part and says its share of the whole; a fact is said once.

## 2026-11-26  uf-f3 item 6: Rebalance (p6-rebalance-first-view)
Finding: the one filled button belonged to the optional new-money box, the trades sat two screens down, and each trade repeated its verb in an amber or green pill.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the answer first ("4 kinds of investment are off target. Moving $179,850 fixes it, all in accounts where a sale costs no tax."), what is left out said just above the trades in plain words ("kind of investment", not "asset class"), the trades right under it as stacked records without pills ("Keep as cash" for a cash row); with enough new money the trades are what it buys and the full rebalance is one quiet row, "Without the new money"; "New money to invest" a quiet row (saved at once, green line naming the new answer, Undo); where sells come from under "How this is worked out"; no filled button on the answer.
Changed: modules/investments/rebalance/view.js, README, module.test.mjs.
Rule: an optional box never holds the page's filled button; a page whose answer needs no tap in the app has none (the trades are made at the bank) [judgement for the lead: the batch spec says "one filled button"; critic G2 asks to log it or make Next filled; Next is the shell's]. A pill never repeats the word beside it, and green/amber are not used to tell buy from sell. A list never contradicts the sentence over it ("nothing has to be sold" over sales).

## 2026-11-26  uf-f3 item 7: Goal prioritizer (p5-prioritizer-on-time)
Finding: every goal said "on time" in green while the same row said it gets far less than it needs; "Left over $1,548, every dated goal on time" read as already true; the page had no answer.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title says today ("All 4 goals are behind today"), the sentence the move ("These amounts get every one there on time." (what is left, $1,548 a month, is the tile beside it)), and "Use these amounts" (filled) right under it; when the money is short each outcome that is not zero is named ("With the amounts below, 1 arrives on time, 1 arrives late and 2 get nothing."; one goal: "There is nothing left for it."); a goal whose date has passed is said first; each row says "behind today" in amber before "on time with this amount" in green; "Set my own numbers" (outlined Save) and "How this is worked out" (how the amounts are chosen) as two quiet rows.
Changed: modules/goals/prioritizer/view.js, README, module.test.mjs; tests/first-view.known.json (figures 15 -> 14).
Rule: a headline states what is true today; a suggestion is never coloured as if it were already true; a sentence that counts outcomes names each one that is not zero; one is spoken of as one.

## 2026-11-26  A chosen chip is a tint, not a second filled button (p1-08, p2-selected-chip-is-a-filled-button)
Finding: `.chip.on` was painted exactly like the one filled button (solid accent, white words): the Monthly check-in showed "October" solid blue under "Save today's totals", Quick answers "30 years" beside "See the answer", Pay off debts "+$50: Jul 2030". Two or three solid blue things on a screen broke the one-filled-button rule by look.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the look the setup questions already used for a chosen answer, in core/ui/base.css for every page: a light accent tint behind, an accent edge of 2 px drawn inside (an inset shadow over the 1 px border: the edge adds no width; the bold words add up to about 2 px, which wrapped no row of chips anew at 320 px), accent words, bold. No check mark added for all chips (it would widen them); Will the money last? keeps its own. Words read 5.8:1 light and 7.8:1 dark.
Changed: core/ui/base.css `.chip.on`; docs/CONVENTIONS.md "The shared look"; tests/uf-f1-look.test.mjs.
Rule: a chosen chip is a light accent tint with an accent edge and accent words; the solid accent is only ever the one action of the screen.

## 2026-11-26  Buttons keep room from their neighbours (j1-btn-text-gap, p1-33, p4-form-button-gap)
Finding: buttons sat 0 to 1 px from the words or boxes beside them: Settings' "Test the connection" on its form's Save and on "Your plan is saved in this browser only.", the Monthly check-in's "Finish the October check-in" on the note box, Your plan's "Start the October check-in" on "A copy to print or save".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one rhythm block in core/ui/base.css, for a row of buttons (`ui.row`) and a button standing alone in a card or a part: 10 px to the words under it (what is not drawn between, an empty answer box, a hidden line or a file box behind its button, one or two of them, is skipped: Voice notes and Statements), 12 px from a sentence, box, form or notice above it, 14 px to the next card. Rows that space their own children with a gap (chips, a form's buttons, a record's buttons) are left alone, so nothing inside a row moves. The guide strip's two text buttons were already the same size on one baseline (no change).
Changed: core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a page puts its buttons in `ui.row` and gives them no margin of its own; the kit keeps 10 px under and 12 px over a row of buttons.

## 2026-11-26  A form's tick box sits on its words' row (p2-form-kit-tick-and-heading, p4-score-checkbox-layout)
Finding: in every kit form a tick box sat alone on the line under its words ("I must pay this", "Unspent money rolls into next month", "My spending figure already includes health insurance"); a form's heading sat on its first label ("Add an envelope" on "Category", "Add an income" on "What is it"); changing "Eating out" still showed "for example, rent".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: ui.form draws a tick box as one row, box first then its words, the whole row a 44 px tap target, a help line under the words; a heading right over a form keeps 12 px; a help that is only an example ("for example ...", "e.g. ...") is said under a box that opens empty and not under one that opens with a value; it is decided when the form is drawn (and at its reset), never while typing, because a line that went at the first letter moved every box under it 23 px under the thumb (fix round). A help that explains and ends with an example ("what you pay each time, for example 1,200") always shows. Credit score's three bureau ticks keep the page's own row.
Changed: core/ui/dom.js (form: class field-tick, example hints), core/ui/base.css; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a tick box is [box] words on one 44 px row that is all one tap; an example is said under a box that opens empty; nothing under a box moves while the person types in it.

## 2026-11-26  Information is quiet (p8-pill-and-notice-colours)
Finding: `ui.notice("info")` drew an accent edge on an accent tint; stacked (Withdrawal order three, Roth conversions two) the boxes read like a row of warnings, and the same blue also means chosen and the action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a grey box (the panel's second shade) with a grey edge (line-2) and the page's own dark words, no blue; green, amber and red keep their coloured edges. Still a box, because the same notice also answers a tap ("Everything in this file is already on file. Nothing to do."); the first build had no edge and grey words, and a review found it read as loose help text (1.05:1 against a white card). Grouping three facts into one fold is each page's own work (listed for the lead).
Changed: core/ui/base.css `.notice.info`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: information is a quiet grey box with a grey edge and dark words; only good, attention and bad carry a coloured edge; three facts in a row go in one fold.

## 2026-11-26  Done is a green tick, not a line through (p1-24)
Finding: the guides' step lists struck a done step through ("The questions"), which reads as removed; the Monthly check-in and Next best action show a done step without one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no strike-through; the step's name is grey beside its green tick.
Changed: core/ui/base.css `.steps li.done .lbl`; docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a done step is grey with a green tick; nothing in the app is struck through to mean done.

## 2026-11-26  A status pill stays on its row on Needs attention (p1-25)
Finding: on Needs attention the pill ("fix now", "check") sat on a line of its own under each title, so every row was a line taller and the eye met the word after the title instead of beside it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Needs attention's own scoped rule (`.al-t`): the title and the pill share the first line, the words wrapping on the left, the pill at the right; the title keeps at least 60% of the row, and a pill that would leave it less drops under the words. Other lists keep the kit's pill after the words: a first build made it a rule for every `.page-list`, and a review found it detached Goals' and Debts' pills from their names and drew "[ended] ended" on Income.
Changed: modules/overview/alerts/view.js (its STYLE and the title's span); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: a pill at the right of a row's first line is a list's own choice, only where the row carries no state at the right already; the title keeps at least 60% of the row.

## 2026-11-26  A long intro is one sentence on a phone (p13-hero-size)
Finding: Backups' intro ran seven lines at 390 px (nine at 320) in a plain card; the page's answer was pushed below the first screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Backups keeps its first sentence in the card as it was drawn and puts the rest in one part of core/ui/more.js, a 44 px row named "More about these copies" (kind "item"), drawn at the intro's own size; no word dropped. The Change log's two-sentence intro stays whole: folding it saved less than the fold's own row (a review measured the folded card 32 px taller at 390). The first build's own "More" button (32 px wide, a bare word) and the tinted card are gone.
Changed: modules/system/backups/view.js (the intro only) and its README and module test (S11); docs/CONVENTIONS.md; tests/first-view.known.json (Backups' empty-plan words entry deleted: within the budget now); tests/uf-f1-look.test.mjs.
Rule: fold an intro only where it saves at least two lines at 390 px; the rest goes in a part that names what it holds, at the intro's size.

## 2026-11-26  "Our guess" only under an empty box (p3-guess-line-under-own-value)
Finding: Debts > Visa card: the box held the person's own 23.9 and the gray line under it still read "Our guess: the average rate on cards that charge interest. On the statement; type 22.9 for 22.9%." (the same under "Payment a month $190"), so a person read their own figure as the app's guess.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form kit says our guess's sentence only under a box that opens empty (the guess is then what is used); a saved figure keeps the field's own help. It is decided when the form is drawn (and by setGuess, and at the form's reset), never while typing, so nothing under the box moves under the thumb. Nothing about what is saved changes.
Changed: core/ui/dom.js (form and setGuess: `.help-guess` span, shown for an empty box); docs/CONVENTIONS.md; tests/uf-f1-look.test.mjs.
Rule: "Our guess" is said under an empty box only; under the person's own figure the help says what to type, never whose figure it is.

(The first build also made a removal's green line end when the person left the page, `data-visit-line`. A review found it took the Undo away after Back on Goals and Contacts while Expenses and Income, which draw their own line, kept it: two rules at once, and the only way back gone. It was taken out; every list keeps its line and Undo on Back as before. For the lead: fix.md.)

## 2026-11-26  Net worth: the answer first, Edit opens under the row, Delete with Undo (p3-nw-first-view, p3-nw-edit-jump, p3-nw-delete-no-undo, p3-months-disagree)
Finding: Net worth opened on four equal tiles with no sentence; every row carried Edit and a red Delete on a line of its own with "as of 11/11/2026" ten times; owned and owed ran together; Edit opened the form a screen away at the foot of the list; Delete asked through the browser's pop-up with no Undo; "$33,700 is cash or easy to sell" disagreed with Cash on hand's "Usable today $4,200".
Options offered: none new; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided around the owner's earlier choice. The owner's choice of 2026-09-15 (Pass 2, round 4, finding 1: B, "keep both buttons, smaller, right-aligned on the name line"; buttons keep the 44 px height with narrow padding; balance moves to the second line) stays: every row keeps Edit and Delete in sight on its name line. Tapping the row instead (that entry's option A) is not built and is not proposed again.
Builder chose: the figure with its change and line (the line now the tile's whole width), then one sentence "You own $572,700 and owe $285,600.", then one shut row "2 more numbers" (Cash you can use today, Cash on hand's own figure and words; Invested for later); "Your accounts" in two groups, What you own and What you owe; each row as the owner chose it (the name with Edit and Delete on the first line, the kind and the amount on the second) with a date only when it is not the list's usual day ("Balances as of 11/11/2026." said once); the row itself is not a button and has no "›" (the two buttons are the ways in, so a thumb scrolling the list opens nothing and a tap on a button never also toggles the row). Around that choice the track changed what the buttons do: Edit opens the row's form right under it instead of a screen away (a second Edit shuts it; Edit says whether it is open), named for its account ("Change Chase checking"), so typing left in one row is kept for that account when another is opened and both notes name it (e3-P1); a row's save says the new answer when it moved ("House saved. Your net worth is now $302,100.", e3-P10); Delete (and a saved total's Remove) happens at once, with no pop-up, the green line and Undo where the row stood; no second Remove inside the row's form (one place for one action; the desktop table, which has Edit alone, keeps "Remove <name>" in its form); "More on this" with four questions. The one filled button stays "Save today's totals" (the check-in and the guide name it).
Changed: modules/balance/net-worth/view.js (ownOweWords, usualDate, cashLine, edit, removeAccount, the phone record), README, module.test.mjs (one-figure.js, private-fund.js and worked.js keep their words "tap Edit ...", as before the track); tests/ue-e3-own.test.mjs; tests/first-view.known.json (entry removed: 15 figures).
Rule: A list page's row opens its form under itself, named for its own item, and removes at once with Undo where it stood; the answer page says its figure in one sentence before any tiles; two pages that show the same money show one figure from one function. A choice the owner already made about a page's rows is kept when the page around them is redrawn.

## 2026-11-26  What you own: no kind chosen for you, four boxes first (p3-assets-kind-default, p3-assets-form-long)
Finding: adding a belonging, "Kind" started on "Electronics and computers": a sofa typed and saved without touching it was worth $154 after three years, stated plainly from a default nobody chose; the form showed eleven boxes at once (1,100 px, "Add it" at y=1810).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Kind starts on "Choose one" and must be picked ("Pick what kind of thing it is." at the box); leaving the name box while Kind is still "Choose one" fills the kind a clear word of the name points to (sofa -> Furniture, laptop -> Electronics, ring -> Jewelry), never over a kind the person picked. First view of the form: What it is, Kind, What you paid, Day you bought it; the other seven under the kit's "More details (optional)", shut for a new belonging. "Worth a look" keeps three rows and folds the rest from six; the hand-written "How worth now is worked out" became the page's "How this is worked out" part.
Changed: modules/balance/assets/view.js (guessKind, FIRST_BOXES, the form, rest() and part()), README, module.test.mjs (S11); tests/ue-e3-own.test.mjs; tests/first-view.known.json (boxes 10 -> 4).
Rule: A choice box never starts on a real answer nobody picked: it starts on "Choose one", or on what the person's own words clearly say.

## 2026-11-26  Cash on hand: the answer once, the months to aim for in place (p3-liq-first-view, p3-months-disagree)
Finding: 330 words on the first view; the target said three times in the card and again in two tiles; the filled button under the fold inside a 60-word paragraph; "Change how many months ›" left for Assumptions; "enough for now" in amber over an amber bar; money kept for a goal listed under "Usable today" while the tile above left it out.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the card says "0.9 months covered" with one sentence, then "Months to aim for:" chips 3 / 6 / 12 / Type my own in place (the numbers alone, one line at 320 px, so the filled button is no lower than before: e3-P6) (the same field Assumptions writes, with Undo); "enough for now" in the plain pill over a muted bar; the tiles keep only Usable today, After one-time costs and Investments you could sell; the three lists are one part "Where the money is"; an account a goal saves in sits under "$11,500 more is set aside for goals (not counted)", Net worth's own words; the move card's paragraph drops its "(after tax, bills and saving)" aside.
Changed: modules/balance/liquidity/view.js, README, module.test.mjs (S11); tests/ue-e3-own.test.mjs; tests/first-view.known.json (310/18 -> 200/7).
Rule: A setting the answer rests on is changed in place with chips and an Undo, not by a link to the settings page; a status that is the plan's own order ("enough for now") is never amber.

## 2026-11-26  Remove with Undo on What you own, Accounts and Rental (p3-nw-delete-no-undo)
Finding: removing a belonging, a balance saved for a day, or a rental asked through the browser's pop-up and had no Undo; the green line appeared at the top of the page, away from the thumb.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the row (or the rental's cards, or a job on Your home: e3-P11) goes at once, no pop-up; a green line where it stood names it with an outlined Undo (the line is itself the list's item, so after another page and Back the shell puts it back in the same place, never at the top, and Account detail's "Balances by day" stays open while it holds one: e3-P8) ("Sofa removed.", "Removed the balance for 10/1/2026.", "Cabin removed."), and Undo puts it back exactly ("Sofa is back."), built with today's kit (ui.undoable + ui.notice with undo) as Expenses does. Net worth did the same in the first commit of this track.
Changed: modules/balance/assets/view.js, modules/balance/accounts/view.js, modules/property/rental/view.js, their READMEs; tests/ue-e3-own.test.mjs.
Rule: Nothing a person typed is removed through a pop-up: it goes at once with an Undo on the green line where it stood.

## 2026-11-26  A big purchase and Renovation: say what is missing, not zeros (p3-purchase-empty-wrong)
Finding: on a new phone A big purchase showed "$0 Left over each month" and, in green, "Fits in the money left each month: $0 still spare." under a $156 payment, and "There is not this much usable cash: the rest is set aside for goals" with no goals and no accounts; Renovation said "Usable cash is $0: not enough to pay cash."
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while income or spending is missing, the left-over tile, the fit lines and "Goals give way ..." are not drawn; while no cash account (checking, savings, cash) is on file, the pay-cash line is not drawn (a home, a card or a retirement account is no cash: e3-P4); one gray line says once "Add your income, spending and accounts to see whether it fits." ("bank accounts" when other accounts exist) with one 44 px row "Add them ›" under it (e3-P5); the price heads the card of the ways instead of a lone tile (e3-P13). Renovation: no way is named cheapest while the cash is unknown ("Add your accounts to see whether you could pay cash, and the cheapest way for you." and the 44 px row "Add them ›"; pay cash is not grayed out). A month short with no goal to take from is amber ("Needs $1,451 a month more than you have left."), never green.
Changed: modules/property/purchase/view.js (missingFor), modules/property/renovation/view.js, READMEs; tests/ue-e3-home.test.mjs.
Rule: A page never states an answer built on a figure the plan does not have yet: it says once, in gray, what to add, with one link; green is only for a fit the plan's own figures show.

## 2026-11-26  Your home: the year says what it leaves out; the figures ahead say whose they are (p3-home-year-cost-silent, p3-home-ahead-unlabelled, p3-proj-precision, p3-todays-dollars-two-meanings)
Finding: "A year of owning it" added up to $20,153 from upkeep and interest alone and said nothing of property tax and home insurance; typed, the year became $29,353 (+46%); the green line said only "Saved."; the "Ahead" rows' bold figure had no label and every figure ran to the dollar ("$228,438"); "Not in today's dollars." beside Projection's "in today's money"; the details opened on ten boxes.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a gray line under the year's total while either is missing, "Not counted yet: property tax and home insurance.", and under it a 44 px row "Add them ›" opening the details at that box; the save says "Saved. A year of owning it is now $29,353."; each Ahead row "$228,000" over "yours, of a home worth about $451,000; $223,000 still owed", rounded by the projection's rule, and "Not adjusted for rising prices. Rounded."; "More on this" is the kit's question rows; the details open on What you paid, Year you bought it, Property tax a year, Home insurance a year, the other six under "More details (optional)".
Changed: modules/property/home/view.js (notCounted, roundShown, the form), README; tests/ue-e3-home.test.mjs; tests/first-view.known.json (boxes 10 -> 4).
Rule: A total that leaves out a usual part says so under itself, naming the part, with a link to its box; a figure for a later year says whose it is and is rounded; "today's dollars" means only prices taken out, and nothing else.

## 2026-11-26  The home goal for an owner who moves (j2-F28)
Finding: for a family that owns a $380,000 home with $265,000 owed and wants a bigger one, the home goal answered a first-time buyer: "$60,000 buys a home of about $247,000", and the money selling would free was nowhere. (Critic e3-P2: a card that only mentioned the sale, beside unchanged figures, gave two answers.)
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when the plan holds a home the page is "Your next home" and counts the sale: what Your home's "If you sold today" leaves ($92,200) is cash at hand with what is set aside (compute's `params.sale`); the hero says "Selling your house would leave about $92,200 after its loan and the costs of selling. With your "House down payment" goal of $60,000 on top, that buys a home of about $574,000, the most your pay supports."; the one cash card lists "From selling your house" and "Still to save" under "Cash needed"; "When you get there" works from the same cash; "How the sale is counted" (shut) holds the sums and what keeping the home would mean. The first-time buyer's "your goal buys" sentence is never an owner's answer. Without `params.sale` compute is unchanged (Your plan quotes only what the pay supports).
For the lead: Get started should ask "Do you own your home now? Would you sell it to buy the next one?"; until then an owner is taken to sell.
Rule: A page about buying a home never answers an owner as a first-time buyer: it counts what the present home would leave, with the same figure as Your home, and says what keeping it would mean one tap away.

## 2026-11-26  Life insurance: two people short answer in two lines (j2-F29)
Finding: with two people short, the answer came as one ten-line paragraph that said everything twice ("If Ana died this year, Bo and Cy would need about $278,000 to stay on track; no life insurance is on file. Term life insurance until about 2040 ... If Bo died this year, ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one line each, "If Ana died: about $287,000 short." / "If Bo died: about $306,000 short.", the usual cover said once in a quiet line, the full sentences under "Why these amounts"; one person short keeps its headline and two sentences (a fold of one figure is not worth a tap). No figure changes; the policy chips were not built.
Changed: modules/insurance/life-needs/view.js, README; tests/ue-e3-home.test.mjs.
Rule: When an answer has one figure per person, the first view gives one line per person with the figure; the sentence that explains it is one tap away, said once.

## 2026-11-26  Words: one list of type names, one meaning of "today's money", figures ahead rounded (p3-realestate-word, p3-todays-dollars-two-meanings, p3-proj-precision)
Finding: Your home said "Add the home on Net worth as Real estate" where Net worth's list says "A home or land"; Accounts and Update my balances used a second set of type names; Renovation's "in today's dollars" meant "counting what cash would earn" beside Projection's "today's money" (prices taken out); Rent or buy said "$104,290 ... buyer $187,220" ten years out.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Net worth's plain type names everywhere these pages name a type ("(type: A home or land)"; kept as one list although "Roth (tax-free later)" no longer says 401(k) and "Car or personal loan" covers a personal loan: e3-G4, for the lead to record); Renovation "counting what cash earns" (with "That allows for the 6.1% a year your cash could earn meanwhile"); Rent or buy and Your home "Not adjusted for rising prices. Rounded." with figures years out rounded by the projection's rule, Rent or buy's lead the difference of the two rounded parts so the three add up (e3-P7).
Changed: modules/property/home, renovation, rent-vs-buy views; modules/balance/accounts and update views; READMEs; tests/ue-e3-home.test.mjs; modules/balance/update/module.test.mjs (one pinned word).
Rule: A type is named by Net worth's one list; "today's dollars" means only prices taken out, and nothing else; rounded figures shown together add up.

## 2026-11-26  Bills: one headline with or without a bank file, one meaning of "bills" (p2-bills-headline-shrinks, p2-three-meanings-of-bills)
Finding: Bills said "$5,426 a month in regular bills and payments" for the invented family (its typed lines, eating out included) and "$117" the moment a bank file was in (only the three charges found there): the mortgage left the headline. "Bills" meant three totals on sibling pages ($5,826, $5,426, $4,768).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: regular bills = Expenses' must-pay bills (the lines marked "I must pay this" and the payments you must make on debts: Expenses' own $4,768) plus the charges the bank shows coming back that are not on Expenses or Debts yet, each once. "$4,768 a month in regular bills." / "The bills you must pay, from your Expenses page. Eating out and 3 more are spending you can change, so they are not counted."; with the bank file "$4,885 ..." / "... and 3 more your bank shows coming back ($117 a month), not on Expenses yet." The list holds every amount in the headline, the found ones marked "from your bank", and ends "12 bills come to $4,885 a month." The empty page: filled "Type your bills", outlined "Import a bank file".
Changed: modules/cashflow/recurring/view.js, compute.js (billsOf, new; compute() unchanged), README; tests/ue-e2-month.test.mjs, recurring/module.test.mjs.
Rule: "Bills" on Your month's pages means must-pay bills, counted once whatever the source; a bank file adds to the figure, never replaces it.
Update 2026-11-30 (e2-P5, e2-P10): a found charge that may be inside a typed line is not added ("$4,768" with or without the family's bank file); the left-out lines are said under the list, not in the sentence.

## 2026-11-26  Budget: the bank's suggestions in one tap (p2-budget-suggestions-taps-lost)
Finding: building a budget from the bank's suggestions took 17 "Use it" taps; each tap redrew the page (a green line and an Envelopes card appeared above), so a quick second tap was refused by the shell's tap guard: 1 of 5 at 300 ms.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: with no envelope yet, the headline is the start ("Start your budget from what you really spend" / "17 kinds of spending, $2,253 a month on average over your last 3 whole months. Use them all, then change any.") with the one filled button "Use all 17 as my budget"; one change adds them all; "17 envelopes added, $2,253 a month in all. Tap one to change it." with Undo. Each "Use it" also has Undo and data-taps="repeat". The typed form folds while suggestions offer the start; spending with no envelope comes after the suggestions.
Changed: modules/cashflow/budget/view.js (suggestWords, useWords), README; tests/ue-e2-month.test.mjs.
Rule: a list of suggestions has one button that takes them all, said back with its total and an Undo.
Update 2026-11-30 (e2-P1): a single "Use it" says its line at the foot of the list; "Use all" sits under the list once an envelope exists.

## 2026-11-26  Paycheck: what lands in the bank first (p2-paycheck-redesign)
Finding: Paycheck opened with a 52-word W-4 warning, then a pay stub to the cent for each earner, a 41-word method note and a hand-drawn fold of 16 boxes; 2,341 px with no sentence that answered.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headline "About $10,798 lands in your bank each month." (one earner: "About $1,567 lands in your account each payday."), one line per earner ("Ana takes home $2,888 every two weeks (pay $3,900), about $6,257 a month."); the W-4 warning as one amber line under it, only for two earners on joint W-4s with Step 2 empty; each card Pay / Taken out / Take-home in whole dollars and "Of every $100"; "The whole pay stub" and "Set my own numbers" as parts of the card; the notes in "How this is worked out"; "More on this" as questions. The Withholding check button stays (inside the stub part): another page reads what it writes.
Changed: modules/cashflow/paycheck/view.js, README, module.test.mjs (S11); tests/ue-e2-month.test.mjs; tests/first-view.known.json (paycheck 360 words, 30 figures -> within the word budget, 21 figures).
Rule: a page about a paycheck says what reaches the bank before how it is worked out; cents live on the stub, one tap away.
Update 2026-11-30 (e2-P6, e2-P14, e2-G4): "lands in your account" for both; "Set my own numbers" opens with three boxes, the rest under "More options".

## 2026-11-26  Where the money goes: one sentence first (p2-spending-redesign)
Finding: no answer sentence: a Month select alone in a card, three tiles, then 15 category rows, 10 shops and 5 lines (3,223 px); captions such as "4% · 1 transaction · up 2676% from Sep 2026"; "Uncategorized" with a pill and no action.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "You spent $2,577 in October, $449 more than September." (one sentence per case), lede "The most went to Car, gas, transit ($1,312). 21 purchases, about $83 a day."; the month select under it (chips were not used: up to 13 months); "Where it went" five rows then "N more kinds of spending"; a row's line is its share and change, in dollars outside -90%..+300%; "Not sorted yet · Sort it ›"; shops and biggest purchases as parts; "More on this". The tiles go.
Changed: modules/cashflow/spending/view.js (spendHead, spendLede, rowChange), README, module.test.mjs; modules/transactions/categories/module.test.mjs (one row's words); tests/ue-e2-month.test.mjs.
Rule: a percent change is said only between -90% and +300%; beyond that, in dollars.

## 2026-11-26  Budget (50/30/20): the verdict first; moving a bill says what it changes (p2-budget-percent-redesign, p2-count-as-want-silent)
Finding: no headline; the first card was taxes; the verdict sat under three bars; "Count as a want" changed a bill's must-pay mark for the whole plan with one tap, the words "now counts as a want." and no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 one sentence per case ("Your must-pay bills take 40% of your take-home pay. The usual limit is 50%, so you have room."); unplaced money named under it ("has no job yet: it counts as saved here"); the tax card a part after the groups; the buttons "Not a must-pay bill" / "A must-pay bill" with the green line "... no longer counts as a must-pay bill, here and on Expenses (your emergency fund target leaves it out)." and Undo. The split chips and keeping unplaced money out of "saved" (a compute change) are left for later.
Changed: modules/cashflow/budget-percent/view.js (verdictWords, moveWords), README, module.test.mjs; tests/ue-e2-month.test.mjs; tests/first-view.known.json (260 words, 35 figures -> 250, 30).
Rule: a button that changes a mark other pages use names those pages in its green line and has an Undo.
Update 2026-11-30 (e2-P7, e2-P11, e2-P13): the buttons are verbs again ("Count as a want" / "Count as a need"); "of what comes in after tax"; "is not spent or saved anywhere in your plan".

## 2026-11-26  Forecast: the verdict is the headline; one payday said once; chart labels (p2-forecast-first-view, p2-forecast-pay-twice, p2-forecast-chart-labels)
Finding: the title was the headline and the answer a grey line with dates as 12/6/2026; two select boxes (about 180 px) sat between the answer and its figures; a 38-word footnote ("Right column: ..."); with a bank file and typed pay the same payday was listed twice with no word; month labels drew as "NoDec" and the lowest label crossed the line or ran past the edge.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "No shortfall in the next 90 days." / lede "Your lowest day is Saturday, December 12, with $11,242." (shortfall: "You run short on Friday, January 15, 2027."); the choices as chips under the chart (accounts only when more than one); the footnote and the two page buttons in "How this is worked out"; one amber line "One paycheck may be counted twice: your bank shows "Payroll Deposit" and Income has Ana's salary. If they are the same pay, mark the bank one "Not regular" on Bills." with "Check it on Bills" (the figures stay as worked out until the person answers); month labels 30 units apart; "lowest $11,242, Dec 12" kept inside the chart with a halo.
Changed: modules/cashflow/forecast/view.js, README; tests/ue-e2-month-b.test.mjs; tests/uc-c3-empty-pages.test.mjs (two headline patterns); tests/first-view.known.json (forecast 220/26/2 -> 140/26/0).
Rule: a day the person must act on or look for is written out ("Saturday, December 12"); a doubt about a figure is one amber line that says how to settle it, and the figure is not changed behind the person's back.
Update 2026-11-30 (e2-P3): the amber line now says the figures below count both until the person says, and is settled on Forecast with "They are the same pay" (Undo), no longer "Check it on Bills".

## 2026-11-26  Income statement: one sentence, signs that mean one thing (p2-income-statement-first-view)
Finding: four tiles and no sentence, the usable figure ("A typical month: $2,125 kept") fourth; "Money in -$6,827" in red and "Money out -$3,381" in black (a minus bad in one row, good in the next); money out drawn as red bars though red means bad; "2 unfiled".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "In a typical month you keep $2,125." / lede "$4,571 comes in and $2,446 goes out, from your last 6 full months of bank files."; the four totals in "The figures"; plan versus real as sentences ("Your bank shows $6,827 a month less coming in than your plan says.", "You spend $3,381 a month less than your plan says."); bars accent for in, grey for out, red only for a month that ends short; "kept $2,454" / "short $120"; "2 not sorted".
Changed: modules/cashflow/income-statement/view.js (statementWords, gapWords), README, module.test.mjs (S11); tests/ue-e2-month-b.test.mjs.
Rule: a difference between the plan and the bank is said with "more" or "less" in words, never with a sign; red marks only a month or figure that is short.

## 2026-11-26  Budget: the start from Expenses leads; an envelope over says "$55 over" (p2-budget-first-view, p2-budget-over-wording)
Finding: with no bank file the page was the title "Budget", 33 + 20 words of explanation, then a second card "Start from your expenses" saying it again, the button at y=521; an envelope over read "-$55 left" in red beside an amber "over" pill and a red bar; "Uncategorized $129 so far" had no action; the "Spending fast" note showed with no fast row.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "Give each kind of spending a limit." / "Your Expenses page has 12 kinds of spending, $5,826 a month. Start from those and change any.", the filled "Use these as my budget" and the outlined "Import a bank file instead" in the hero, one line on what an envelope is, the kinds in "What becomes your budget"; "$55 over" in red with the red bar and no pill; "Not sorted yet" with "Sort it ›"; the fast note only beside a fast row. The month as chips (with a bank file) is left for later.
Changed: modules/cashflow/budget/view.js (EXP_HEAD, expLede, EXP_ENVELOPE, leftWords), README, module.test.mjs (four pinned rows); tests/ue-e2-month-b.test.mjs.
Rule: an amount past its limit is said as "$X over", never as a negative "left"; one signal for one state.

## 2026-11-26  p2-three-meanings-of-bills (Irregular expenses, Budget)
Finding: "Bills" meant three totals on sibling pages; Irregular expenses called a gift or a trip a bill, Budget called every line on Expenses a bill.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one vocabulary on the Cash flow pages: "regular bills" (Bills' figure), "must-pay bills" (marked "I must pay this" on Expenses), "spending" (everything that goes out), "costs" (the lines on Irregular expenses).
Changed: Irregular expenses "Tap a cost that comes yearly ...", "Change it on Expenses", "Each cost that comes ..."; Budget "On your Expenses page, with no envelope", "Add what you spend", "In your envelopes, not counting must-pay bills", "What do my once-a-year costs need each month?".
Rule: "bills" in a total means regular or must-pay bills only; a line of spending is a cost or spending, never a bill; "the bill due March" may still name one payment that falls due.

## 2026-11-26  p2-recurring-fold-length (Bills and regular payments)
Finding: "See or change each bill" opened to 2,215 px (found bills, then every typed expense again, then every income); "How this is worked out" was 1,030 px of matching rules; "Not a bill" and "Not regular" named one idea.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the fold holds only what needs a decision; the method in three sentences with the methods page one tap away; one button word.
Changed: the fold "Found in your bank files" (status "N not on Expenses"), the typed lists gone from it (they are rows of Biggest first), "Not regular" on every found row and on the What changed lines.
Rule: a fold holds what a person decides there, never a second copy of a list already on the page.
Update 2026-11-30 (e2-P11): the button is "Not a regular bill" on a charge and "Not regular pay" on a deposit.

## 2026-11-26  p2-subscriptions-polish and p2-empty-states-bank-first (Subscriptions, Budget)
Finding: Subscriptions' headline was a bare "$1,236 a year"; a "typed" pill; an outlined "Not a subscription" heavier than the price; "$39.00 every month / · next 12/12/2026" broke with the dot leading; the empty page made "Import a bank file" the filled way and spoke of "transactions" and "payee".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: H1 "Your subscriptions cost $1,236 a year."; "from your bank" on found rows instead of a pill on typed ones; whole dollars when whole; "next Dec 12"; "Not a subscription" as a quiet text button; typing first when empty.
Changed: modules/cashflow/subscriptions/view.js (headWords, detailWords, shortDay), budget's envelope line "from your bank files".
Rule: where typing works, typing is the filled first way and a bank file the outlined second; a row's own "not this" action is a quiet text button, never heavier than the row's figure.

## 2026-11-26  p2-sinking-add-handoff (Irregular expenses)
Finding: the empty page's one filled button "Add an irregular expense" dropped the person on the generic Expenses form (set to "Every month") with no way back.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: add in place: four boxes (What is it; How much each time; How often as chips Once a year · Every three months · One time; When is it due next), saved to Expenses, a green line with Undo; with costs listed, the form folds behind "+ Add another irregular cost".
Changed: modules/cashflow/sinking-funds/view.js (addForm, costFrom, addedWords, ADD_PERIODS), README.
Rule: a page that lists a kind of thing adds it in place; it never hands the person to another page's general form to add one.

## 2026-11-26  p2-shared-costs-title (Sharing costs)
Finding: one adult and the empty plan saw the bar "Sharing costs as a couple" over "Split a bill with friends or roommates"; two quiet rows had no status while the others did.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the title "Sharing costs" (fits a couple and roommates alike); statuses "what each keeps" and "none yet".
Changed: modules/cashflow/shared-costs/module.js title, docs/MODULE_CATALOG.md row, view.js statuses, module.test.mjs (three pinned statuses).
Rule: a page title fits every household that can open the page; every quiet row of a parts card carries a status.

## 2026-11-26  p2-fold-labels-and-statuses (Budget, Irregular expenses)
Finding: a fold named "Set my own numbers" held a method choice; Irregular expenses and Forecast explained their own layout ("Right column: ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Budget's row "How I budget" (status the way chosen); a small "to set aside" over the right-hand column of Irregular expenses; Paycheck's statuses already read "N set by you" (run 1); Forecast's line moved into How this is worked out (run 2).
Changed: budget/view.js (part title), sinking-funds/view.js (COLUMN label, ONCE_SPREAD only with a one-time cost).
Rule: a fold's title says what it holds; a column is named by a label over it, never by a sentence about the layout.

## 2026-11-26  Removals with Undo on your month's pages (Bills, Subscriptions, Sharing costs)
Finding: "Not a bill" / "Not a subscription" and Sharing costs' Remove and "Mark as settled" asked through the browser's pop-up first.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the change at once, a green line naming it, an outlined Undo (ui.undoable + ui.notice with undo), built as modules/cashflow/expenses/view.js does it.
Changed: recurring/view.js hideRow (and hiddenWords), subscriptions/view.js okLine, shared-costs/view.js remove and settle.
Rule: a removal on these pages never asks through a pop-up; it is done, named and undoable in one tap.

## 2026-11-26  Paycheck's shares with amounts hidden (look pass)
Finding: with "Hide amounts" on, "Of every $100 of pay: $18 goes in tax ..." read "Of every $••• of pay: $••• goes in tax", saying nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the same shares as percents: "Of your pay, 18% goes in tax, 7% into savings, and 75% reaches your account."
Changed: modules/cashflow/paycheck/view.js (sharesWords).
Rule: a ratio is said as a percent, never as dollars "of every $100", so it survives Hide amounts.

## 2026-11-30  Critics' round on Your month's pages (e2-P1 to e2-P14, e2-G1 to e2-G5)
Finding: two critics (guard, person on a phone) found one flow worse than before (Budget, taking suggestions one at a time: the green line at the top pulled the page up and quick taps landed on an envelope), a silent wrong choice (Irregular expenses: a tap beside the "How often" chips chose "Once a year"), hand-offs that did not land (Forecast to Bills, Subscriptions to Expenses), a headline that could count a bill twice (Bills), empty pages with no answer (Where the money goes, Income statement), and words.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose (now built):
- Budget: one "Use it" says its green line (with Undo) at the foot of the suggestions, and "Use all N" sits under the list, so the next row slides under the thumb (five taps one second apart add five envelopes, as before this track). "Use these as my budget" has an Undo; its line says only what is new ("12 envelopes made from your Expenses page, $5,826 a month."). The "Not sorted yet" row is one tap target.
- Irregular expenses: the chips sit in a plain div.field (no label); the due date of a yearly or quarterly cost is its next due date (nextDue), so Expenses, Budget and Bills count it from today; card "Add an irregular cost"; the chosen chip in the light tint of Expenses' form.
- Forecast: the pay that may be counted twice is settled on the page ("They are the same pay", with Undo); until then the amber line says the figures below count both; a deposit already standing for a typed salary is no alarm and its rows say "counted as Bo's salary".
- Subscriptions: "Type a subscription" is a form on the page (Undo; "+ Add another subscription" once the list has one); "Change Streaming on Expenses" opens that line's own form with a way back.
- Bills: a found charge that may be inside a typed line is kept out of the headline ("3 more charges your bank shows ($117 a month) may already be in these, so they are not counted"); the sentence under the headline is short; what is not counted sits beside the list's total, quoted; with a bank file "Next due: Streamwell, $15.99, in 7 days." under the headline; "Not a regular bill" / "Not regular pay".
- Where the money goes / Income statement with no bank file: the plan answers ("Your plan says $5,826 a month goes out." / "Your plan keeps about $2,124 a month."), Expenses filled, the bank file outlined; "October 1 to 16"; "Not sorted yet", "payments".
- Paycheck: the words name "Set my own numbers"; it shows how often you are paid and the two taxes, the W-4 and deductions under "More options: the W-4 and deductions"; the two-jobs line has its own button "Check my tax"; "account" for one or two earners; the two-earner month adds the rounded lines.
- Budget (50/30/20): "Count as a want" / "Count as a need"; under the bars only what is new ("Your largest: Rent $950, Car loan $350. ..."); "of what comes in after tax", and the fold says why it is more than the Paycheck page's take-home; "$3,884 a month is not spent or saved anywhere in your plan: it counts as saved here."
Decided (e2-G2): Bills' "regular bills" stays must-pay bills on Expenses and Debts plus the charges the bank shows that are not in the plan yet; lines typed without "I must pay this" are spending the person called changeable and are named under the list as not counted.
Changed: modules/cashflow/{budget,budget-percent,forecast,income-statement,paycheck,recurring,sinking-funds,spending,subscriptions}/view.js, recurring/compute.js (billsOf's `maybe` option; compute() unchanged), READMEs; tests/ue-e2-fix-*.test.mjs and the pinned words in ue-e2-month*.test.mjs and the module tests.
Rule: a green line after a tap in a list is said where the list is, never at the top of the page; nothing new is drawn above the row the thumb is on.
Rule: a tap target never sits inside a <label> that holds other buttons.
Rule: a doubt the page names is settled on that page, with an Undo; a hand-off opens the very form or row it names, with a way back.
Rule: a found item that may already be inside a typed one is not added to a total until the person says.

## 2026-11-26  Remove with Undo, everywhere (j2-F14, p2-remove-browser-dialog-no-undo, p5-remove-native-confirm, p6-native-confirm, p10-02, p11-native-confirm, p11-categorize-no-undo)
Finding: about fifty pages asked "Remove this?" through the phone's own grey pop-up, titled with the web address: it looked like an error, often named nothing ("Remove this rule?"), and what it removed could not be taken back. Filing a payee on Categorize wrote a lasting rule without a word.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the kit has one call, ui.removeWithUndo(store, mutate, name, { text, back }), built on ui.undoable: the thing goes at once, the page's green line names it in the person's own words and figure ("Deleted Green Cart Grocery, $36.32 on 10/4/2026.", "VTI and its 2 lots removed from Brokerage.") with one outlined Undo that stays until the next change and puts the plan back exactly; "X is back." after. The line stands where the removed row stood (ui.atRow), and the line after the Undo stands where the row came back and brings itself into view. A second removal on the same page while the first Undo is unused takes it along ("Pat Example and Kim Sample removed.", one Undo puts both back) until the person leaves the page. A row's own button says what it does ("Remove" on Past imports and Statements), never "Undo". After an Undo the words have one shape, "<what> is back" ("Your spending is back as it was."), and a name the person typed is not its subject when it may be plural ("The grant “New hire units” is back."). Bulk and one-tap writes that had a question first (File all, Link all, Use these amounts, Reset to defaults, a Diagnostics fix, Keep, Use this mix, Use age N, Add allowances to spending, Use these costs) happen at once with the kit's Undo; what the question used to say is in the green line or was already on the page above the button. Categorize: "Filed under Groceries: 2 transactions from Corner Market. Every Corner Market from now on goes there too." drawn where the payee's row stood, and its Undo takes back the categories and the rule. People: a retirement age already passed is saved and said ("... so the plan counts Bo as already retired. If that is not so, tap Undo: the form comes back as you typed it."); its Undo puts the plan back and reopens the form as typed with the cursor in Retirement age. Goal prioritizer: Use these amounts draws the kit's green line with its Undo inside it (no more "Put back my amounts"), brought into view. Transfers' Unlink and a business expense's own Remove have their Undo too.
Changed: core/ui/dom.js (removeWithUndo), docs/CONVENTIONS.md, the views, READMEs and tests of 43 pages in Transactions, Insurance, Goals, Investments, Household, Estate, Career, Retirement, Scenarios, Taxes, the AI sorter and System; tests/ue-e1-remove-undo.test.mjs.
Rule: Taking one thing out of the plan, or a bulk or one-tap write, happens at once and its green line, where the row stood, names it and carries the kit's Undo; a second removal keeps the first one's Undo; a row's own button never says "Undo"; ui.confirm is kept only for what an Undo cannot put back (erasing the plan from a device, laying a backup or a file over the whole plan), in words that say what is lost. Not converted yet (listed in docs/CONVENTIONS.md for whoever owns them): balance/accounts, assets, liabilities, net-worth; cashflow/recurring, shared-costs; property/home, rental; goals/travel; retirement/contributions.
Accepted trade-off (e1-G2): an Undo lives on its page; leaving the page ends it. A removed import or statement says in its green line how many transactions went, before any further tap.

## 2026-11-26  Erase my plan from this phone, apart from Download (p13-erase-copy)
Finding: Settings' red "Erase the copy on this device" sat in a row with Download and Restore; on a phone with no computer the "copy" is the only plan, so it read as harmless.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the button reads "Erase my plan from this phone" ("Erase the pretend plan" in the sandbox), at the end of Your data under a hairline and a small heading "Start over", with one line: "Download a copy first: it cannot be brought back." (in the sandbox: "This erases only the pretend plan.") (with a computer: "The plan on your computer stays as it is."). Not folded: one line and one button are less than a fold is worth (first-view rule S7). The question stays: "Erase your plan from this phone? Everything you typed here is deleted and cannot be brought back. Download a copy first if you may want it." The line under Download/Restore is shorter ("Keep a copy anywhere. Restoring replaces this plan with the file."), so the first view has fewer words than before (213 against 214).
Changed: modules/system/settings/view.js, README.
Rule: A control that destroys what cannot be brought back sits apart from everyday ones, last, says whose data goes and from where, and keeps a plain question.

## 2026-11-26  The way on leads through the topic, then back to the plan by name (p6-next-sibling, p7-way-on-generic, p8-next-leaves-retirement, p9-next-island, p11-path-next-wrong, p12-05, p13-continue-wording, p5-nowhere-next)
Finding: every page that was not shown as a step ended with the same quiet row, "Continue your plan: step 2 of 8 ›" (or "Continue your plan: Set your first goal ›"), whatever the page and however full the plan: after Annuities, Settings or Help a person was sent to "step 2" with no name, and a person working down Investments or Retirement was never handed the next page of the topic (nine of thirteen topic audits).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: still exactly one quiet row, no second menu and no new walk (2026-11-06 kept); only where it leads changed. On a page not shown as a step: the next page of the same topic in the manifests' `order` (as the menu sorts it; a page another topic lists first through `also` walks in that topic: Debts, "Next in Debt: Pay off debts ›"), in plain words where its title is a builder's word ("Next in Investments: How your money is split ›" for Allocation, "Medicare at 65" for Medicare and IRMAA; the page keeps its title), the topic's name said only when it is one word ("Next: Bills and regular payments ›"), skipping pages that are off, placeholders, not offered to this household, the resting pages (Dashboard, All pages, Your plan, Get started, Set up my plan, Quick answers, Step by step) and the page itself; Import with transactions waiting, "Next: file the 12 transactions waiting ›" to Categorize (its word "file"); the topic's last page and All pages, "Back to your plan: <the next step's name> ›" ("Your month", "Set your first goal", "question 3 of 7"; the Dashboard's own button keeps "Continue your plan"), "Back to your plan ›" once the path is done. The path's next step reached another way keeps "This is step 2 of 8 of your plan ›". On an empty plan every page keeps the one "Set up my plan ›" (fix round: Settings and Help leading deeper into System was not better), and a page whose own filled button is that start draws no row. The row's words wrap inside it (never past its border at 320 px with the largest text).
Changed: modules/overview/guide/compute.js (topicFor, topicNext, topicWords, WAY_NAMES, importNext, RESTING, continueFor, pathWay), modules/overview/guide/frame.js (topicOf, `.gb-cont a` wraps), guide README, tests/ud-d1-way-on.test.mjs, guide/module.test.mjs and dashboard/module.test.mjs (pinned sentences).
Rule: the one quiet row names where it goes, in plain words; inside a topic it is the topic's next page; "step N of M" is said only on a step; an empty plan has one start; the row wraps, never runs off the screen.

## 2026-11-26  A guess the page itself moved is said (b2-N1)
Finding: "Our guess for groceries went from $620 a month to $640 a month." never showed in the real app: Debts, Income and Expenses write their own guess again in the same save, so the settle step's list of moved guesses was empty (Debts: a store card's rate 29.9% to 9.9% moved our payment guess $70 to $40 in silence).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the shell compares the guess ledger before and after each update (same path, same key, another figure) and adds those moves to settle's own, each path once from its first figure to its last; the green line on the page that shows the guess then ends "Our guess for credit card payment went from $70 to $40 a month."; a page whose own line already says both figures is not told again (Debts says it in one sentence: "Saved Store card. Our guess for its payment went from $70 to $40 a month: type the real one when you have it."), and nothing is added while amounts are hidden
Changed: core/shell-words.js (ledgerMoves, mergeMoves, movedWords), core/app.js, modules/balance/liabilities/view.js (movedPayWords), docs/CONVENTIONS.md.
Rule: a promise in the docs about what the screen says is proved by a walk in the real app, not only by the function.

## 2026-11-26  Debts under Debt everywhere (b2-P14)
Finding: Debts was under Debt in the menu (2026-11-26 `also`) but not on All pages or in Help.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Help's directory lists a topic's `also` pages first in its section (inside the shut fold); All pages lists the page first in the Debt card while no word is typed, with a short line "Loans and cards", its full row staying in Own and owe; Help counts a section's own pages ("Debt 8 pages"); the head line "158 pages across 18 topics." became "158 pages." so the first view's count does not rise.
Changed: modules/system/help/compute.js and README, modules/overview/pages/view.js.
Rule: every list of pages by topic follows core/groups.js `also` the same way; a word typed lists a page once.

## 2026-11-26  One short name for the required withdrawal step; twin titles told apart; a what-if's kept typing (b2-P15, b2-G3, p4-notsaved-no-save)
Finding: "The yearly amount the law requires" took two to three lines in the top bar at 320 px with the largest text; search showed two identical rows "Emergency fund"; after a reload a what-if box with nothing to save said "Not saved yet. Undo my typing".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the step is "Required withdrawals" (the page's own title, the plain words the spec uses for RMD) in the path, Your plan's rows and search (the old phrase still finds it; one line in the top bar at 390 px; at 320 px with the largest text it is still two short lines, as it was); in the menu a title two offered pages share is followed by a few quiet words from each page's purpose ("Emergency fund · how long it lasts", "Emergency fund · your goal"; another pair would show its topic); typing put back on a form or card whose buttons save nothing says "Still here from last time." with "Clear it", a saving form keeps "Not saved yet. Undo my typing".
Changed: modules/overview/guide/journeys.js, guide/compute.js RESULT_ROWS, core/search.js (PLAIN, TWINS, twinWords), core/app.js (menu link), core/place.js, core/shell-words.js (KEPT).
Rule: a step's name fits one line of the top bar at 390 px with the usual text; two rows never read the same; "Not saved yet" only where there is a Save.

## 2026-11-30  The debt guide's first step on Debts; the health score names pages by their titles (L1, L2)
Finding: step 1 of "Pay off what I owe" sent people to Net worth and its Type box while Debts has its own short form; Plan health score said a goal's turn "comes on Next best action", a page now called "What to do with spare money".
Options offered: none; the lead added both items on 2026-11-29 and the builder built them.
Builder chose: the step opens Debts with "Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first)." (Show me where rings "What kind"); the health score says "when its turn comes on What to do with spare money." from one constant tested against the manifest's title.
Changed: modules/overview/guide/journeys.js, modules/overview/health-score/compute.js, tests/ud-d1-l1-l2.test.mjs, tests/ud-d1-words-back.mjs (older stored digests read the words back).
Rule: a page is named on screen by its title as the menu says it; a guide's step opens the page whose own form does the step.

## 2026-11-30  Quick taps on the way-on row (d1-P10)
Finding: tapping the row about every half second through a topic lost some taps (core/taps.js new-page guard).
Options offered: none; the builder decided.
Builder chose: leave the guard as it is: it stops a double tap skipping a page, and at under a second between taps a person has not read the page.
Rule: none new.

## 2026-11-26  Debts in one place: one short form on Debts (j2-F19, p4-cards-add-3pages)
Finding: one debt lived in two forms on two pages: "+ Add a loan or card" on Debts threw the person onto Net worth into a form with a list of 19 kinds and no rate and no payment, and "Next: its rate and payment" brought them back for a second form; a first card took three pages and seven taps.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one form on Debts itself ("What you owe" always asked, never our guess; a quiet "I owe nothing" on the empty page; a kind tapped after typing changes the form in place, the gray figures following what is typed; the open form and its kind kept over a reload), the same three boxes the questions ask ("What you owe", "Paid a month", "Interest rate a year") with the kind as chips (Credit card / Car loan / Mortgage / Student loan / Other) above them; the name, the lender, whose it is and a card's limit under "More details (optional)"; a name left empty is the kind's ("Credit card", then "Credit card 2"). Open on an empty page, folded behind an outlined "+ Add another debt" once there is a debt. The green line says the figures back with an Undo ("Visa card added: $2,400 owed, $75 a month at 22.9%."). It writes in one update exactly what Net worth's form and then the Debts form wrote (proved in the browser against c4e226f). Credit cards' first card opens it set to Credit card (?add=credit&back=debt/credit-cards) and the green line carries "Back to Credit cards ›".
Changed: modules/balance/liabilities/add-debt.js (new), view.js, README; modules/debt/credit-cards/view.js; tests/ud-d2-debts.test.mjs, modules/balance/liabilities/module.test.mjs.
Rule: A thing a page is about is added on that page, in one form that asks what its answer needs; the kind is chips, the name is optional, and the add is said back with its figures and an Undo.

## 2026-11-26  Pay off debts: the plain case first, the better one as the move (j2-F21)
Finding: "Debt-free by June 2040" assumed the car's $450 keeps going onto the mortgage for ten more years and said so only in small print; a family reads the date on their loan papers and does not believe the headline. A rate typed 3.75% showed as 3.8%.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: until a plan is saved, the headline is each debt on its own payment ("Car loan gone by February 2030. Mortgage gone by January 2046."; three or more: "All paid off by January 2046"), and a card "Pay them off sooner without paying more than today" offers rolling each finished payment on, with its month and saving, and Save plan (still the path's own action and the words the guide's ask names, so it stays the one filled button: the item's "outlined" would have left the step with none). After saving, "Debt-free by March 2039". Debts and Mortgage give the plan's second date only once a plan is saved. Rates as typed on Debts and Pay off debts. The order moved into "How this is worked out" as chips beside the three orders (a fold called "More options" failed the vocabulary and the worth-a-tap checks); one debt has no orders anywhere.
Changed: modules/debt/payoff/compute.js (ownWay, new; compute() unchanged), view.js, README; modules/balance/liabilities/view.js (rateText).
Rule: A headline states what is true if nothing changes; a better way is the move under it, with its saving and one button.

## 2026-11-26  One-tap extras on Pay off debts (j1-debt-one-tap, p4-payoff-ticks, p4-payoff-hero-dense, p4-payoff-two-extras, p4-payoff-stale-ok)
Finding: the best advice ("$100 more a month would end it 38 months sooner") was gray text nobody could tap; a box and Save plan were needed; green ticks stood beside debts years from paid; the hero held five figures; two places held "extra"; a green "Plan saved" stayed beside a red box.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: chips "None / +$50 / +$100 / +$200 / Type my own" (choice() from more.js; None always there, lit at no extra), each with the month it gives and the saving ("+$100: Mar 2030, saves $2,961"), saved at once with a green line and Undo; under the plain case a normal line before the chips says each also keeps the finished payments going, the chips say the month only (eight figures, R4), and the green line names both parts with the saving against what is paid now; an Undo that leaves no plan says the plain case. "Save plan" shows only until a plan is saved and reads the open box at the tap (refusing a box it cannot read). A chosen chip is drawn soft (scoped style, as on Expenses). Hero "$720 a month: 3 years 8 months and $7,799 of interest."; the extra set on Debts is said once under the chips without a second figure; each debt's row numbered, never a picture or a tick; with amounts hidden a preset stays readable ("+50 dollars"); typing in "Type my own" takes the old green line away.
Changed: modules/debt/payoff/compute.js (extraEffect, new), view.js, module.test.mjs, README; tests/first-view.known.json (payoff entry removed: now within its budget).
Rule: A suggestion with a figure is a chip that does it, saying its result before the tap; a tick means done, never "planned".

## 2026-11-26  Refinance: the long-run cost in the headline (p4-refi-buried-cost, p4-refi-echo)
Finding: an offer that adds $86,476 of interest and nearly eleven years was told only in the gray small print of the fourth tile; the green "Compared: $1,505 a month, $475 less than now." was repeated word for word under it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when the whole loan costs more, one sentence with both sides is the headline ("$475 less a month, but $86,476 more interest and 10 years 10 months longer."), the verdict the line under it, and the same sentence in amber first in "What this offer does" (where the page lands after Compare); when it costs less, the sentence is a plain line under the verdict; the green line says what was compared ("Compared: 5.5% over 30 years.").
Changed: modules/debt/refinance/view.js (bothSides, comparedWords), README, module.test.mjs.
Rule: A choice that saves now and costs later says both in the same sentence, amber when the later cost is larger.

## 2026-11-26  What lenders see: the verdicts are the first view (p4-ratios-verdicts-hidden, p4-ratios-30pct)
Finding: the page's four verdicts ("Card limits in use 85% hurts a lot", the housing figure) sat in a fold named "How this is worked out"; "gets you under 30%" stood beside "21% of your income" and never said 30% of what.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the headline leads with the worst verdict in its row's words ("Lenders would see 85% of your card limits in use: hurts a lot"), the debt payments said in full under it; a card "What a lender would see" right under the headline: each graded ratio as a record (name and figure on one line, its grade as a pill under it), worst first; the plain explanations, the months-of-income figure and a renter's home-lender sentence stay one tap away so the first view keeps to eight figures (R4); "under 30% of your card limits".
Changed: modules/debt/ratios/view.js (verdictOrder, cardsWords), README, module.test.mjs.
Rule: A page whose answer is several verdicts shows them all on the first view, worst first, each one line; how they are worked out is what folds.

## 2026-11-26  Mortgage: the answer is the headline (p4-mortgage-headline, p4-mortgage-nochange-tile, p4-mortgage-yearlist)
Finding: the headline was the loan's name; a one-line card "How the years left were worked out" sat above the what-if; the biggest text before typing was a "no change / Extra $0 a month" tile; six "Year N" rows (600 px) sat on the first view.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Paid off in January 2046" / "$190,195 of interest still to come." with the loan's figures in one muted line; the years card only when it explains something; the extra tile only once an extra is typed; the schedule behind one shut row "Year by year · 20 years" (part kind item), as records.
Changed: modules/debt/mortgage/view.js, README, module.test.mjs; tests/first-view.known.json (mortgage words and figures entries removed: now 124 words, 5 figures).
Rule: A tile waits for the figure it answers; a schedule is one quiet row.

## 2026-11-26  Empty debt pages: one way, in plain words; a renter is told what the page is for (p4-mortgage-renter-empty, p4-empty-two-pages)
Finding: Mortgage and Refinance told a renter to "Add the mortgage"; the empty debt pages sent people to two other pages in builder words ("as an account on the Net worth page (type Mortgage) ... on the Debts page"), with buttons named after pages.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: someone who rents (no mortgage or home on file, a rent among the bills) reads "This page is for a home loan. You rent, so there is nothing to work out here yet." with one outlined "Saving to buy a home ›" and no filled button (as Kids' money does for a household without children); otherwise one filled "Add your mortgage" (Credit cards: "Add your first card"; What lenders see: "Add your debts") opening the short debt form on Debts set to that kind, with the way back on its green line.
Changed: modules/debt/mortgage/view.js (homeLoanEmpty, renting), modules/debt/refinance/view.js, modules/debt/ratios/view.js, modules/debt/credit-cards/view.js; READMEs, module tests.
Rule: A page that does not apply says so in one plain sentence with one quiet way to what does; an empty page's one button opens the form that fills it.

## 2026-11-26  More on this on Mortgage and Refinance (p4-mortgage-no-way-on)
Finding: Mortgage, Refinance and Credit score had no "More on this" card while Pay off debts, Credit cards and What lenders see did; Mortgage never pointed to Refinance.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: links() as exported today on Mortgage ("Would a new loan cost less?" Refinance; "When will all my debts be gone?" Pay off debts) and Refinance ("What would paying the mortgage faster save?" Mortgage; "How would a lender see my debts?" What lenders see). Credit score already draws its card once a score exists (before that the page has one way to start), so it is unchanged.
Changed: modules/debt/mortgage/view.js, modules/debt/refinance/view.js, READMEs.
Rule: (already 2026-11-06) every answer page ends with "More on this", each row a question, never the page itself.

## 2026-11-26  Credit cards: the instruction first, the 0% example named (p4-cards-hero-long, p4-cards-fold-status, p4-cards-row-layout, p4-zero-card-two-defaults)
Finding: the hero was 75 words and 8 figures with the one instruction last; the 0% fold's status said "tight month"; each card's amount sat in a narrow right column; the 0% move's 15 months and 3% fee were never said to be an example (Consolidation uses another).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: headline "Put extra money on the Visa card first: it costs the most (29%)." and one lede "$9,800 on 3 cards. About $220 a month goes to interest. You use 85% of your card limits."; the under-30% line and its button under the list; each card a record (name and amount on the first line); the fold's status "example: 15 months" until an offer is typed, then its months and fee; pills "29% interest"; "Open my payoff plan" and "+ Add another card" in one row; "(an example: 15 months, 3% fee)" on each card's 0% line and "These figures use an example: ..., a common offer. Type the offer you have below." inside, until an offer is typed. Consolidation's own default (another builder's page) is unchanged: see build.md.
Changed: modules/debt/credit-cards/view.js, README, module.test.mjs.
Rule: A figure built on an assumed offer says it is an example where the figure is, and names the example.


## 2026-11-29  Your credit score in plain words, changed or removed (p4-score-notsure, p4-score-no-edit, p4-score-checkbox-layout, p4-score-jargon, p4-mortgage-no-way-on)
Finding: a saved "Not sure" 640 read "pick it with your next score to see what it means"; a score could not be corrected or removed; the three "Frozen at ..." ticks sat label over box with no word of where to freeze; "subprime", "near prime", "superprime" and "bureau" were on screen; "More on this" waited for a score.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: VantageScore's tiers in plain words (poor, fair, good, excellent, with what each means); "Not sure" says what both common kinds call the number ("fair on either kind of score (both call 601 to 660 fair)"), or both words when they differ; "Change it" beside "+ Add a newer score" opens the score's form with Save and "Remove this score", each with Undo; the ticks on one row under "Frozen at", with each company's site named; "credit report company" for "bureau"; "More on this" before a score too (one row).
Changed: modules/debt/credit-score/compute.js (VANTAGE_PLAIN, plainWord, eitherWords; compute() unchanged), view.js, README, module.test.mjs.
Rule: A figure a person typed says what it means even when its kind is unknown, and can be put right or taken off with Undo.

## 2026-11-26  What to do with spare money: the answer, three steps, the rest one tap away (p1-09)
Finding: Next best action had a clear first card, then three screens of wall under a consultant's title: each month's money in seven rows, eleven steps each with a sentence, a blue date line that looked like a link and a gray reason, and a hand-written "Why this order" quoting forum wikis.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the page is called "What to do with spare money"; after the hero, "The order" shows the step just done, the one now and the next still to do, each a title and one line; a step to check or resting on our guesses stays in view; the rest is "N more steps"; the month and the reasons are "How this is worked out".
Changed: modules/overview/next-best-action (module.js title, view.js), its README and tests; tests/first-view.known.json (figs 37 to 10, words under budget).
Rule: a list of steps shows the one done, the one now and the next; a step's reason lives on the page it opens.

## 2026-11-26  The check-in saves the totals in place (p1-12)
Finding: the monthly check-in's step "Save the month's net worth" sent the person to Net worth to find "Save today's totals" at the foot of that page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the step is done where it is asked: the hero's filled button is "Save today's totals", it writes the same totals as Net worth's button, and the green line names the figure with an Undo.
Changed: modules/overview/monthly-review (compute.js saveTotals, totalsBefore, putTotalsBack, totalsNow; view.js; README); tests/ud-d3-overview.test.mjs.
Rule: a step of a checklist that is one tap of saving is done on the checklist, never by sending the person to another page's foot.

## 2026-11-26  The check-in in plain words (p1-13, p1-24)
Finding: "The October 2026 check-in" broke at "check-" on a phone; "File what came in" read like income; three gray "optional" pills; month chips with no label, newest first, under the button.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Your October check-in" (year only when not this year, "check-in" never broken); "Add this month's bank file", "Sort the new transactions", "Compare spending with your budget" with "(optional)" in the line; "Which month" chips under the hero, older first; a done step is a green tick and "Done".
Changed: modules/overview/monthly-review (compute.js step titles and two details, view.js, README); tests/ud-d3-overview.test.mjs.
Rule: a heading never breaks inside a hyphenated word; "optional" is a word in the line, not a pill; a done step is a green tick and the word "Done".

## 2026-11-26  Quick answers: the question first, the answer in one bold line (p1-14)
Finding: Quick answers opened with about 1,000 px of plan recap; each row put the answer above its question and three to six lines of detail under it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a row is the question as its title and the answer as one bold line; the detail is on the page the row opens; the list goes through rest(). The reviewer's "three rows and 2 more answers" was not taken: R19 never hides fewer than three rows, so five two-line rows show.
Changed: modules/overview/quick/view.js, README, module.test.mjs; tests/first-view.known.json (420 words and 12 figures to 340 and none over budget).
Rule: a row that answers a question names the question first and gives the answer in one line under it.

## 2026-11-26  A quick answer says yes or no, and green only for good news (p1-15)
Finding: "Will my savings last?" put a green "Saved. It lasted in 18 of 69 stretches." over money that ran out 51 times in 69, and its sentence ("In most stretches since 1928 ...") never said yes or no.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each case opens with its answer ("Yes.", "Very likely.", "Maybe.", "Probably not.", "No."); the line after a save is green only for "all" and "most", otherwise no line at all (fix round P9: the grey "Worked out from your numbers." box said nothing; the answer itself takes the focus and is read out). Earlier: a plain notice "Worked out from your numbers."; "periods" instead of "stretches".
Changed: modules/overview/quick/compute.js (lastWords: words only, plus `good`), view.js, README, module.test.mjs.
Rule: a confirmation is green only when the news it carries is good; over bad news it is plain.

## 2026-11-26  How am I doing? in plain words, sources once (p1-19)
Finding: the page spoke a survey's language ("Against families whose head is 35 to 44 (the Federal Reserve's 2025 survey)", "median $155,600", "0.9x pay", "you 0.0x pay") and printed a source line under every card; an empty page's only button was the bare word "People".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one plain sentence under the answer; "typical household your age", "years of pay", a zero in words; the sources once at the foot in "Where these numbers come from"; title "How am I doing?"; empty button "Add your birth date ›".
Changed: modules/overview/benchmarks (module.js, view.js, README, module.test.mjs); tests/first-view.known.json (340 words, 28 figures to 250, 23).
Rule: sources are said once per page, at its foot, one tap away; a ratio is said in units a person knows ("years of pay").

## 2026-11-26  Our guesses: sources by publisher, what is left, the range (p1-17, p1-27, p1-16)
Finding: "Where our guesses come from" opened into 70 tables (16,864 px); after "These look fine" the hero still said "2 to look over" and an empty "Better guesses" card stayed; a rate of 1350 was answered "Type the rate as a number".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the part "Where these numbers come from" lists one row a publisher, each opening its tables, single-table publishers together under "Others"; the hero says "Looked over on Nov 26. N figures are still our guesses."; the emptied card is not drawn; a rate too high says the range (0 to 60 for an interest rate).
Changed: modules/overview/guesses/view.js (the sources fold drawn by part(), not by hand), README, module.test.mjs.
Rule: a long reference list is grouped by who published it, each group one row that opens; a box that refuses a number for its size says the range.

## 2026-11-26  Needs attention: one start on a new phone, pills under the title (p1-22, p1-25)
Finding: on a new phone Needs attention listed four chores, each opening a raw page; a row's pill dropped to its own line, indented further than its title; "fix" was amber beside a red dot; "to fix, to check, to do" were never explained.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the sibling empty state ("Nothing to look at yet", one sentence, filled "Set up my plan ›"); the pill under the title, flush left; "fix" red; the hero says "to fix now", "to check" and (fix round P11) "can wait", the pills saying the same words ("fix now", "check", "can wait") and a set-up row "to set up"; first "for when you have time".
Changed: modules/overview/alerts (view.js with scoped CSS, two compute sentences, README); tests/first-view.known.json (empty 120 words: now under budget).
Rule: a status pill sits under its row's title, flush left, in the colour of the row's dot.

## 2026-11-26  A goal says by when and why it waits (p1-29)
Finding: the Life timeline and the monthly check-in said goals were "due" (a bill's word) and waited for "their turn on Next best action" (a page's name, not a reason).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared sentence: "$20,000 by June 30. Behind: needs about $1,200 a month." / "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it." (the reason named from the step that finishes as the goals' turn starts; the year only past the next twelve months).
Changed: modules/overview/timeline/compute.js (goalLine and its helpers: words only), modules/overview/monthly-review/compute.js (uses them), READMEs, tests. Plan health score's copy of the old sentence is another track's.
Rule: a goal is "by" a date, never "due"; a wait gives its reason, never a page's name.

## 2026-11-29  Fix round after two critics (ud/d3)
Finding: the critics found the old page name "Next best action" still on Goals, Goal prioritizer, Pay off debts, AI critic and Contributions (and the search could not find it by that name); a 60-word, six-figure row in "The order"; step numbers that jumped (3 then 6); a third control asking for the spending; the check-in's net-worth row still sending people to Net worth's foot; no button after the save; "October" and "October 2026" on one page; Quick answers' "69 30-year periods"; survey words and an 11 px label on How am I doing?; Our guesses' "looked over" line 1,000 px from its button; Needs attention's legend and pills in different words; the Timeline saying a goal's date twice.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: every other page names the page by its registry title, and "next best action" stays one of its search words; Goals says why a goal waits in the Timeline's words; a row of The order is one short line (at most 20 words and two amounts; the life-insurance step its own title); no numerals on The order (tick, filled dot for now, open dot for the rest); the card under the order says only the other guess ("Jo's pay ... changes what is left each month the most") while the hero asks for the spending; the pill a block of its own; Ruth's hero "and your tax-saving retirement accounts are full". The check-in's net-worth row saves in place while it is to do ("Tap to save them."); Housekeeping's "Save today's totals" opens Net worth at its Over time card; after the save the hero's filled button is the first thing worth a look ("Check the goals ›") and the Finish button is outlined, the lede keeps "check-in" whole; when nothing is left, the finish card comes right under the hero; every month on the page and on a step's back link is "October" (the year only when not this year); the green line's date is the row's ("on 11/29/2026"); "The app works without one". Quick answers: "thirty-year periods", the answer takes the focus, five plan answers still all show (a fold would be a third part outside the parts card, S2). How am I doing?: "About 1.8 times what a typical household your age has ($155,600)", "Nothing in retirement accounts yet", the bar's two labels as text in --fs-sm under the bar. Our guesses: "✓ Looked over on Nov 29." beside the button until a guess newer than the look appears; a publisher's name is not repeated in its own row; the status stays "18 publishers" (20 characters at most, S3). Needs attention: legend and pills "fix now", "check", "can wait", set-up rows "to set up". Timeline: a goal row's date line is left out when its sentence says the date.
Changed: modules/overview/{next-best-action,monthly-review,quick,benchmarks,guesses,alerts,timeline}, modules/overview/guide/frame.js (reviewName), modules/goals/goals, goals/prioritizer, debt/payoff, ai/critic, retirement/contributions views; tests (ud-d3-overview, ud-d3-words-back.mjs, the three digest tests, net-worth #35 list); tests/first-view.known.json (three entries lowered or removed).
Rule: a renamed page is named by its registry title everywhere, and its old name stays a search word; a list row is one short line; numbers on a list only where every step is shown; a save's next step is the hero's filled button.

## 2026-11-26  Will the money last?: the age in the answer, one sentence in months, and chips that try a figure without saving
Finding: the retirement answer never said the age it was about ("The money lasts"; the age was the sixth thing in the card, 13 px), its first card was 153 words and 5 money figures with the filled button touching the next line, the deeper pages and the only picture hid in "5 more numbers", "Can we stop at 62?" cost 7 taps on People and changed the real plan just to look, every what-if save had no Undo, a 24-year-old with nothing saved read "We don't know yet" three times, the Social Security card and its own filled button stood above the answer, figures to the dollar sat beside rounded ones, "on top of health insurance" was said three times, a retired widow read "you plan to spend ... (our estimate)" and "Retirement starts in 2026 (nobody in the plan works now)", and "The numbers this answer uses, whose each one is" was not English (reviews j1, j3, j4, p8, 2026-11-26). Two critics then found that a try could say "It lasts, just" where the same plan kept said "Lasts in about 4 of 10 pretend futures", that tapping one person's age moved the partner's, that "(now)" was not the plan as it is, that a couple's filled button fell off the first screen, and that "Even ... could pay" reassured below the planned spending (uc/c1 critics, 2026-11-29).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the headline with its age ("The money lasts if Pat and Lee stop at 65 (our guess)", "Your money lasts past age 95", "Runs out at 88 if you stop at 65"); one sentence in months ("You plan to spend about $2,550 a month, what you spend today. Even in a bad run of years your money could pay about $5,600 a month."; below the plan: "In a bad run of years your money could pay only about $6,600 a month, $400 less than you plan."; retired: "You spend about $2,550 a month today."); "Health insurance is counted separately (...)" once ("up to about $X" for a wide range); then the Social Security row under the answer ("Sam's Social Security is not counted yet." with "Add it ›" and a quiet "Sam won't get it" as one group, beside it or together on the line under it), amber only when the headline would change; then the tries, then the one filled button "Check the numbers behind this ↓" with 12 px round it, then health insurance, the line chart small (120 units) under "Your savings each year, in today's dollars" (year labels at least 40 units apart) and "We plan until Pat is 97, Lee 95 (2062). Plan to a different age ›" (round 2: in this order the button is whole on the first screen at 390 x 844 for Pat and Lee, the family and Ruth, on the path and off it). The tries: "Stop work at" (60 62 65 (now) 67, past 67 the years after the plan's own, Type my own). For a couple one row moves both only when the plan has them stopping the same year by our guess ("Both stop in 2027 (Pat 62, Lee 62). Different years"); otherwise each row moves only the person it names, the partner's row one quiet tap away (one line "Also try: Lee's age  Spending") and "Both in the same year" the way back. "(now)" puts back the plan's ages. A try redraws the answer in place ("Trying: ... Nothing is saved unless you keep it."), its headline checked against bad years by the page's own rule, and says the result in one live line right under the row tapped with outlined "Keep Pat 62" (naming all it writes) and "Back to my plan"; the tapped chip keeps the focus. Spending is one quiet tap away for a working household ("Spending" on that line: As today or "$3,000 (now)", +$500, +$1,000, Type my own with today's figure grey). Keep and every other save that moves the answer go through ui.undoable with Undo in the green line, which uses the headline's own words ("Saved: Pat stops at 62. Now: the money lasts if ..."); the hero's "before your change" lines stay out of that drawing. The hero's "This answer rests on ..." became the card's line ("2 not counted"); the average-markets figure went into "4 more numbers" (the bad-run tile a month first); the deeper pages became "More on this" at the foot, each row a question; nothing saved: "Nothing saved for retirement yet" with "$100 a month from now would be about $94,600 at 65 in today's dollars" and $50 / $100 / $200 chips (readable with amounts hidden), "If you have some saved: Add what you own ›", "Start saving ›" filled off the path, none on it; while the bad-run figure is worked out the sentence says "What your money could pay in a bad run of years is being worked out." (never a gap where a figure goes) and holds its height; a plan that cannot answer yet opens on the shared first-steps block (needs.js) under one line of what the page is for; projected figures to the nearest $100 under $100,000 and $1,000 above, on screen only; the settings box shows today's figure grey and its help says it once ("Blank means what you spend today: about $2,550 a month ($30,600 a year), before health insurance."); the rests-on card reads "The numbers behind this answer, and what changing one would do. ..." with "See where this comes from ›" / "Change it ›".
Changed: modules/retirement/projection/view.js, compute.js (words and screen rounding only), README, module test; modules/retirement/levers.js (words); modules/retirement/charts.js (yearSpots: a year label never touches the last; with a gap, as this page asks, no two labels closer than it); core/ui/more.js (choice own.blank / own.placeholder); core/look.js (data-not-money: the app's own preset amounts stay readable with amounts hidden); tests/uc-c1-money-lasts.test.mjs, tests/uc-c1-round2.test.mjs, tests/uc-c1-invariance.test.mjs (+ .json).
Rule: an answer about retirement says the age it is about in its headline, and "(our guess)" while nobody typed that age.
Rule: an answer page offers its main what-ifs as chips that try a figure in place without saving; the try reaches its headline by the same rule as the page, says its result right under the row tapped, and "Keep" (naming all it writes) saves it with Undo; opening, trying or letting go never changes the plan.
Rule: a chip for one person moves only that person; a "(now)" chip is the plan exactly as it is.
Rule: every save that moves an answer carries the kit's Undo in its green line, in the headline's own words.
Rule: a projected figure on screen is rounded one way: to the nearest $100 under $100,000, to the nearest $1,000 from there; the exact figure stays in compute and in downloads.
Rule: a plan with nothing saved is told so, with one real figure of what starting would do, never "we don't know".
Rule: a figure the app offers as a preset (not the person's money) is marked data-not-money and stays readable with amounts hidden.
Rule: on an answer page the order is the answer, its one sentence, the chips that try a figure, the one filled button, then the picture; the filled button is whole on the first screen of a 390 x 844 phone, on the plan path too.
Rule: a sentence is never drawn with a figure missing: while a figure is worked out the sentence says so in words, at the height the filled sentence will take.
Rule: a row's links stay together: beside the sentence when they fit, else together on the line under it, never one alone on a line.
Fix round 2 (2026-11-29, the lead's list from the re-check): the first card reads the answer, its one sentence, the Social Security row, the chips that try a figure, the filled button, and only then health insurance, the small picture and the planning age, so the filled button is whole on the first screen at 390 x 844 on a step of the path and off it (Pat and Lee 642-686 on the path; it was 828-872); the partner's age and the spending tries are one quiet line ("Also try: Lee's age  Spending"); while the bad-years figure is worked out the sentence says so ("What your money could pay in a bad run of years is being worked out.") and never prints an empty figure; a plan that cannot answer yet draws the shared first-steps block of modules/retirement/needs.js; the Social Security sentence keeps its two links together; the year labels of this page's picture stay at least 30 px apart (charts.js yearSpots; the other pages' pictures are unchanged). Rule: on an answer page the filled button comes before the picture. Open, small: at 320 x 568 the button is still lower than before this batch (Pat and Lee 584-647, was 464-527); the card grows about 33 px when the bad-years figure lands for two of the invented households.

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

## 2026-11-26  Your month: the list adds up to the headline (j2-F18, p2-expenses-total-not-list)
Finding: Expenses' headline ($5,826 for the invented family, $2,710 for the renter with card debt) was more than the rows under it: loan payments kept only on the Debts page were in the total but in no row; the one sentence that said so sat inside "Where it goes", which is often not drawn.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: every payment the month counts from Debts is a read-only row drawn like the others, after the bills typed here and before the ones not counted (critics' round c2-P11: four of them filled the first screen); "Visa card / from your Debts page / Change on Debts ›" on the left, which wraps, only "$400 a month" on the right (c2-P8); a link, no form; one "Other loan payments" row when the amount has no name. The list ends "13 lines add up to $5,826 a month", then one quiet line for the rows not counted ("Daycare has ended and is not counted.": c2-P12); the part's status counts lines. No figure changed.
Changed: modules/cashflow/expenses/view.js (debtLines, linesTotal, totalWords); tests/uc-c2-your-month.test.mjs.
Rule: A list under a total adds up to it on screen: every amount in the total is a row, and the list ends with the total in words.

## 2026-11-26  Just one number asks before it changes typed bills (p2-expenses-one-number-trap)
Finding: "Set your month in one number" on a plan with 13 typed bills added a made-up $3,834 line with no warning and no Undo, and then showed "$1,000 left over a month" under a tile reading "$50 Left over".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: keep the owner's shortcut (2026-11-07); on a plan with bills, Save works it out on a copy and says first, in one sentence with the real figures, what it will do ("Your spending adds up to $5,826 a month. To leave $1,000 a month, we add one line, Shopping and everything else, of $3,834 a month. Your goals take $950 of it, so the top of the page will say $50 left over."), plus "Your spending once work stops becomes $6,300 a month too." when that follows, with outlined "Add that line" (or "Change them") and "Keep my bills". When the groups typed on Get started cannot fit, "What's left over is right" names each line with its new figure before the tap ("Rent $900 to $643, ..."). Every write carries an Undo that puts the whole plan back in one update (bills, spending once work stops, Get started's notes, our guesses: short-form.js undoWhole; critics' round c2-P1, c2-P2). With goals the green line says the one figure the top says: "Done. $50 is left over each month once your goals take their $950. You now spend $9,660 a month." (c2-P6); the part's own line the same; the row's status is "set from left over" ("a shortcut" before), never a second left-over figure; the row is titled "Just one number", its first line "Give one total instead of bill by bill".
Changed: modules/cashflow/expenses/view.js (oneNumberWords, monthPart); tests/uc-c2-your-month.test.mjs, tests/followups-leftover2.test.mjs.
Rule: A shortcut that rewrites figures the person typed says what it will do in one sentence with their own figures (each line it changes, and anything that follows from it), waits for a tap, and carries an Undo that puts the whole plan back; a page shows one left-over figure.

## 2026-11-26  Remove at once, with Undo, on Expenses and Income (p2-remove-browser-dialog-no-undo, j2-F14)
Finding: Remove asked through the browser's own pop-up (titled with the web address on a phone) and offered no Undo.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Remove takes the line off at once; the green line "Eating out removed." is drawn where the row stood with an outlined Undo that puts it back with the same id at the same place (ui.undoable); "Eating out is back." after. A green line in the list stays until the next change (critics' round c2-P4: one that went after 4 seconds moved the list under the thumb). Written as one helper (modules/cashflow/expenses/short-form.js removeWithUndo) for a later batch to lift into the kit.
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js, modules/cashflow/expenses/short-form.js; tests/uc-c2-your-month.test.mjs.
Rule: A removal is never asked through the browser's pop-up: it happens at once and its green line, where the row was, carries an Undo.

## 2026-11-26  An empty Expenses page has one start (p2-expenses-empty-four-starts)
Finding: an empty Expenses page offered four ways to start (a two-paragraph hero, the one-number row, a guesses card with chips and two buttons, and a second "+ Add an expense").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "What goes out each month?", one sentence "People like you (one adult renting in Texas on about $48,000 a year) spend about $2,910 a month.", filled "Start with $2,910" (our guesses for the spending alone), outlined "I'll type my own bills", and quiet rows "Give one total instead" (its chips: left over, or the month in all: c2-P15) and "How this is worked out" (the kinds that make the figure; its own part id, so opening it is not remembered on the full page). A debt left out stays on the Dashboard's card; a mortgage not counted is said with "Add it on Debts".
Changed: modules/cashflow/expenses/view.js (emptyWords); modules/overview/guesses/module.test.mjs, tests/sweep-x3.test.mjs.
Rule: An empty page has one filled way to start and at most one outlined other; anything else is a quiet row.

## 2026-11-26  A row's form opens under it, short (p2-edit-form-far-and-long, j2-F15)
Finding: tapping a bill scrolled the page 1,145 px to a form of eight or nine boxes under the whole list.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the form opens under the tapped row (ui.openUnder); first: what it is, amount, how often as chips (A month, A week, Every two weeks, A year, Other), and on Expenses the kind and "I must pay this", on Income the kind of income (a hidden default would mislead: R21 keeps them in sight; an expense's kind is guessed from its name on Add) and, for two grown-ups or more, whose it is as chips ("Ana", "Bo", "Both of us"; a household of one is not asked: c2-P3); the rest under "More details (optional)", which opens by itself only when it holds something and whose line says what ("ends 8/31/2027", "raise 3% a year"). The add form is the same form. Opened from another page or from "Close the gap", the form says "Change Streaming" with the way back beside it, and the row comes to the top of the screen, or the form opens under the tapped gap row (c2-P5). A bill's own form has no "for example, rent" under its name. A chosen chip is drawn soft (accent tint), never like the filled button.
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js, modules/cashflow/expenses/short-form.js (periodChips, foldStatus, guessCategory).
Rule: A row's form opens under the row; a form's first view is what most entries need, with "how often" as chips; the folded part's line names what it holds when that differs from the usual.

## 2026-11-26  Income leads with one sentence (p2-income-first-view)
Finding: Income's take-home figure was gray small print (31 words on nine lines) beside an equally loud "Next year" tile, which repeated the first when no raise was typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: hero "$14,250 a month comes in before tax." / "About $11,398 reaches your bank."; "Next year: $175,914 for the year, after the raises you typed." (a year beside a year: c2-P13) only when a raise is typed; the year, the business-tax clause, untaxed and one-time amounts in "How this is worked out".
Changed: modules/cashflow/income/view.js (incomeHeadWords); modules/cashflow/income/module.test.mjs, tests/one-figure-invariance.test.mjs.
Rule: A page whose answer is one figure says it in a sentence; a second tile that can repeat the first is a quiet line shown only when it says something new.

## 2026-11-26  A bill row says each thing once (j1-expenses-step)
Finding: each bill said its amount and name twice ("Groceries / Our guess ... $400 every month · Groceries · a bill you have to pay / $400 a month / Edit ›") and "Next year about $35,800" floated between the tiles and the folds.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: name, the amount a month on the right with a quiet "›", and one line only for what is new ("our guess: tap to type yours", "you typed this" beside guesses, "$220 a week", "could be cut" on the rows the tile adds up: c2-P7, dates); a row not counted says it once, by its date ("ended 8/31/2026", no pill, no amount: c2-P12); "Next year about ..." in "How this is worked out".
Changed: modules/cashflow/expenses/view.js (rowWords).
Rule: A list row says each fact once; the line under its name is there only when it adds something.

## 2026-11-26  A save says the figure back (j2-F44)
Finding: "Swim lessons added." and "Changes saved." confirmed a mistyped amount unseen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Eating out added: $150 a month." / "Eating out saved: $300 a month." on Expenses and Income, drawn right under the row it is about.
Changed: modules/cashflow/expenses/short-form.js (savedWords, placeNote), both views.
Rule: A save or add on a list says the name and the figure with how often, under the row it changed.

## 2026-11-26  Expenses' two folds are parts of one card (p2-expenses-folds-look)
Finding: "Set your month in one number" and "See or change each bill" were blue boxed rows that looked like links, their contents on the bare page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: rows of one card drawn by more.js parts (black title, gray status, body in the card), in the order the list, "Just one number" (status "a shortcut"), "How this is worked out" (critics' round c2-P9: both are kind "more"; "Just one number" is a pinned title); "See or change each bill" keeps its title (the plan path's step and five other pages name it).
Changed: modules/cashflow/expenses/view.js.
Rule: (already R10 / R12) No fold is drawn by hand; a page's parts are rows of one card.

## 2026-11-26  One vocabulary on Your month (p2-three-meanings-of-bills, j2-F02)
Finding: "Per month", "per month" and "a month"; "bills" meant three totals.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Going out each month" for everything that goes out, "Must-pay bills" for the ones marked must pay, "Could be cut"; always "a month" (Income rows too); a row is a "line" ("Tap a line to change it.", "+ Add another line", "13 lines"); "after tax, spending and saving"; "Your spending adds up to" (c2-P10).
Changed: both views.
Rule: On Expenses and Income "spending" is everything that goes out, "must-pay bills" the ones marked must pay, and the month is always "a month".

## 2026-11-26  Dashboard: one start on a new phone (j2-F05, p1-04)
Finding: a new phone saw six numbered, tappable setup rows competing with the one button, and "Set up my plan" opened a second welcome screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a plain preview with no numbers and no links ("Your plan will show": four lines, then one quiet line "Rough numbers are fine. Stop any time."), one filled "Set up my plan" that opens the first question directly; that question's own Back returns to the Dashboard (`?from=home`), not to a second welcome. A long filled label is balanced over two lines so its chevron is never alone.
Changed: modules/overview/dashboard/view.js (WILL_SHOW, WILL_NOTE; the six-row list is not drawn while a filled button above names the next thing), modules/overview/setup/view.js (Back on question 1 with ?from=home).
Rule: the Dashboard never draws a second walk beside the path; a preview of what is to come has no numbers and nothing to tap.

## 2026-11-26  Dashboard: where the plan is kept (p1-21, j2-F04)
Finding: a phone was told its plan is "on your own computer".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "It stays on this device; nothing goes to the cloud." (Get started's sentence); on a device connected to the PC (the pill says "Saved on your computer"): "It is kept on your own computer; nothing goes to the cloud."
Changed: modules/overview/dashboard/view.js (PRIVACY, PRIVACY_PC, privacyWords).
Rule: say where the plan really is for this device: "this device" when it keeps the plan itself, "your own computer" only when it is connected to the PC.

## 2026-11-26  Dashboard: one decision when a figure is missing (p1-05)
Finding: half-way through setup the Dashboard asked for the same missing spending three ways and carried a separate question card.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inside the where-you-stand card, "What you spend is missing." / "Typical for a household like yours: about $2,910 a month.", then right under it a filled "Type what you spend" (Get started's one-box spending question, whose Save returns to the Dashboard) and an outlined "Use $2,910 for now" ("Use the typical figure for now" while amounts are hidden; the guesses page's own writer, with Undo); the rows that wait on it are not drawn, and rows about other things come after the two buttons.
Changed: modules/overview/dashboard/view.js.
Rule: one missing figure is asked for once, where the person already looks, with its two answers together and never a count of what is missing; the button that says "type" lands on one box; rows that cannot be answered without it are not drawn.

## 2026-11-26  Dashboard: rows on a phone (p1-03)
Finding: a row's sentence was squeezed into a narrow column beside its figure on phones wider than 360 px.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: below 520 px, title and figure on the first line and the sentence full width beneath; the title wraps on its own so the figure stays on the first line at the largest text.
Changed: modules/overview/dashboard/view.js (its own style block).
Rule: on a phone a status row is title and figure on one line, its sentence full width under them.

## 2026-11-26  Dashboard: tiles say empty figures in words (p1-34)
Finding: tiles showed "$0" and "0" for a near-empty plan and up to five lines of small print for a full one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Nothing" for nothing owed (or nothing owned), "None yet" / "Set one" for no goal, "None of it in cash or easy to sell", and "None yet" for an emergency fund with no cash; a word is drawn one size down, as a six-figure amount is; one short clause per tile ("3 behind", "Owned minus owed").
Changed: modules/overview/dashboard/view.js, compute.js (goalsTileLine, words only).
Rule: an empty figure is a word, never larger than the money beside it, and a tile keeps to one or two short small lines.

## 2026-11-26  Dashboard: left over says only what it is after (p1-06)
Finding: "$3,884 left over" stood beside "About $58,000 a year builds up ...", which cannot be added up from it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "After tax, bills and saving." only; the year's sum stays on Next best action.
Changed: modules/overview/dashboard/view.js.
Rule: a figure's sentence never carries a second figure a reader cannot reconcile with it.

## 2026-11-26  Dashboard: the retirement answer names its age (j3-01)
Finding: "The money lasts" never said which stopping age it was about, and the age was the app's default nobody typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "The money lasts if you both stop at 65" / "if you stop at 65 and Bo at 62", and the same clause before a verdict that is not good: "If you stop at 65: check the numbers first", "If you stop at 67: small changes help"; "(our guess)" (never split over two lines) only while nobody typed an age, nobody answered Get started's ages question and Assumptions still has 65; no age when nobody is still working.
Changed: modules/overview/dashboard/compute.js (retireAgeWords, withRetireAge), view.js.
Rule: every retirement verdict says the stopping age it assumes, and marks it "(our guess)" only when nobody chose it.

## 2026-11-26  Dashboard: what you own, mostly our guesses (j1-reveal-headline-guess)
Finding: Riley's first big figure was $13,400 owned, $11,000 of it a car the app guessed, with no word on the tile.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when guesses are more than half of what you own, the tile's small line names it in two small lines at most: "Mostly your car: our guess, $11,000" (else "Mostly our guesses"), and Net worth beside it says "Mostly our guesses", not "Partly".
Changed: modules/overview/dashboard/compute.js (ownGuessLine), view.js.
Rule: a headline figure that is mostly our guess says so on its own tile, naming the guess.

## 2026-11-26  Unmarried partners and tax (j2-F35)
Finding: two adults who are partners, not married, were taxed as one Single return with both pays and one deduction ("owe about $5,744 in April", left-over about $660 a month low for invented Ana and Bo).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: two Single returns where every pay names one of them (IRS Pub. 501, 2026 figures from irs.gov), and each one's own April from their own paychecks on every page that says April (fix round: Federal estimate, Withholding check, Quick answers, Estimated payments, Needs attention, Tax report, Your plan); where a pay names neither of them, no April figure anywhere and one "Say whose pay is whose" button.
Changed: core/math/tax.js, taxes/federal (compute, known, minimum-tax, view, README), taxes/withholding, taxes/estimated, taxes/brackets, overview/quick, overview/alerts, reports/tax, household/people (no "change your filing status" for partners), overview/plan compute, overview/setup compute ("Not counted yet" row only when a pay names no one).
Rule: never show one joint tax figure or one April verdict for people who file apart; say "You each file your own return", never "filing separately" (a married status) for people who are not married.

## 2026-11-26  What to do next never hands back finished work (j1-plan-next-already-done)
Finding: "Make a plan to pay off what you owe" stayed after the debt plan was saved.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a finished guide, or one whose plan is saved, leaves the list; a saved debt plan becomes the real-life act ("Pay $500 a month on Credit cards and Car loan: debt-free by March 2029").
Changed: overview/setup standing().
Rule: a next step is something still to do in real life, never a page already completed.

## 2026-11-26  Your plan: order, rows on a phone, honest calm (j1-plan-layout, p1-30, p1-03, p1-01)
Finding: answers came before "What to do next"; rows squeezed figure and sentence side by side; "Nothing urgent" beside three "Not worked out yet".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: In short, then What to do next (three rows, each with one short line written for it, moves with an amount first), then the answers; below 520 px title and figure on one line, sentence full width beneath; headings follow their rows and a one-row group has none; "See our 1 guess"; when answers wait, say what they wait for and point at the filled button; with nothing to do but an amber or red answer, name that one ("This year's tax: ... $1,241 of it is past due").
Changed: overview/plan view.js, compute.js, words.js.
Rule: never say "nothing urgent" while an answer is missing or amber or red; a heading names only what is under it, and never repeats its only row.

## 2026-11-26  Goals and dots tell the truth (j1-goals-on-track, j1-plan-dots, j2-F38, j3-01)
Finding: "1 goal: all on track" for a fund with nothing going in; grey dots where the Dashboard showed colour; "behind" though the left-over could pay; the retirement verdict named no age.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no date and nothing going in is "not started: no monthly amount yet" with nothing saved, "nothing going in each month yet" with money in it (grey); one goal is named with its figures; dots take the Dashboard's status with a small "(our guess)" tag when the row rests partly on a guess and its sentence does not already say so; "behind" only when the left-over cannot cover it, else the move ("put $1,050 of the $1,245 you have left toward next home ...", or for several "the 3 with dates need about $1,664 more a month between them, and the $3,884 you have left covers it"); the retirement verdict names the stop age of whoever is still to stop work only ("The money lasts if you both stop at 65, the usual age"; nobody left, no age).
Changed: overview/plan compute.js, words.js, view.js.
Rule: green needs money going in; a verdict names the assumption it rests on, and only for people it still applies to.

## 2026-11-26  One left-over figure (p1-06, j1-leftover-figures, j1-verdict-gate)
Finding: "$3,884 left" beside "about $58,000 a year" could not be added up; the figure was rounded four ways; the answer was held back though the guesses' whole range agreed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Your plan says only "after tax, bills and saving", rounded as the Dashboard rounds it (whole dollars; the nearest $10 while it rests on our guesses), names a saved debt extra once; "$600 a month" with "Even if you spend a good deal more than we guessed, some is still left." when it stays above $0 at both ends of the guesses, and What to do next then no longer says it "is not known yet". The Dashboard, Get started's done page and Next best action still hold it back (other tracks' files; proposed to the lead).
Changed: overview/plan compute.js.
Rule: show a figure resting on our guesses whenever the verdict is the same at both ends of their range.

## 2026-11-26  Plain words for the match step (j1-words 1)
Finding: "Check if Riley's job matches retirement saving" made a reader stop.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Ask if Riley's employer adds money when Riley saves for retirement".
Changed: overview/setup compute.js revealWords.
Rule: say the act in the person's words, not the industry's ("match").

## 2026-11-26  After Add or Remove, the changed row, never a blank screen
Finding: j2-F25: after Add or Remove on a list page the screen was empty gray for most of a second (about five with a finger on the glass), with only the green line at its foot; on Expenses the "removed" line was then never on screen. The shell kept the old page height under the redrawn, shorter page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when the page drawn again after a save is shorter than where the person stood, the borrowed room goes at once and the row the save added or changed (with its green line just above it when both fit) comes 12 px under the top bar; after a remove, the save's green line does. A page still working out its answer, or long enough for the place, keeps the old hold. An earlier save's bottom note goes once this save's own line can be read.
Changed: core/place.js (before, afterSave, changedThing), core/app.js
Rule: a save never leaves the screen blank; what changed is on screen within one frame.

## 2026-11-26  Find a page: Best matches first
Finding: j1-search-rank, j2-F41: "debt" listed Pay off debts 9th, under every page of "Assets and debts"; "car loan", "died", "widow", "large print" found nothing useful.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while a word is typed the menu first lists up to five "Best matches" (the title is the word, a plain phrase is the word, the title holds it, then a title starting with it or a phrase holding it; the path's pages first in each), then "By topic", ranked as the 2026-09-15 entry says. Plain phrases added in core/search.js PLAIN.
Changed: core/search.js (bestMatches, PATH_PAGES, titleHit, PLAIN), core/app.js (buildNav)
Rule: the page named for the word is never below a topic's other pages; a plain question people type is added to PLAIN, not to a manifest.

## 2026-11-26  The topic Debt lists Debts; "Own and owe"
Finding: j2-F20: the list of debts was only under "Assets and debts", not under "Debt".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a topic may list a page of another topic first (core/groups.js `also`); the menu's Debt lists Debts first (only the menu: All pages and Help would raise their first-view word count, which may only go down, and Help's list lives in a compute.js this track may not touch; while a word is typed Debts is listed once). "Assets and debts" reads "Own and owe" (rule 14: "what you own", not "assets"). "What you own and owe" was tried first: it wrapped to two lines in the 272 px menu and raised the first-view word counts of Settings and Help, which may only go down.
Changed: core/groups.js, core/app.js (pagesInGroup)
Rule: a page lives in one topic folder; a second topic may list it with `also`, never by moving it.

## 2026-11-26  The way on is never a link to the page itself, never twice
Finding: p2, p1-28: "Continue your plan: Enter what goes out ›" on Expenses linked to Expenses and did nothing; empty Overview pages showed "Set up my plan ›" twice.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: on the page it names, the row reads "You are on the next step of your plan: enter what goes out." with no link; the row is hidden while the page's own filled button goes to the same address.
Changed: modules/overview/guide/frame.js (wayOn, sameWay, contRow)
Rule: one way on per page; it never points at the page it is on.

## 2026-11-26  A moved guess is named, or not said
Finding: j2-F26: "1 of our guesses moved with it." after every add, save and remove named nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: only a guess shown on the page saved is said, by name with its old and new figure ("Our guess for groceries went from $620 a month to $640 a month."); a guess shown elsewhere is not said here.
Changed: core/shell-words.js (movedWords), core/app.js, docs/CONVENTIONS.md
Rule: the shell never says a count of changes it does not name.

## 2026-11-26  A step of the path: one name, one slim strip
Finding: j2-F31, j1-step-names, p1-23, j2-F32, j2-F46, j1-guide-toast: each step had three names ("Your month", "Expenses", "See what's left each month"); its card took a quarter of the first screen; two filled buttons with a form open; "Show me where" pinned the whole task to the bottom.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one strip, "Step 2 of 8 · Your month" with its track (about 30 px; 76 px with its row of links, 126 px at 320 px with Largest text where the links wrap), and only when wanted one row of two text links on one baseline; the step's name in the strip, the bottom card, the top bar and the All steps list (the longer line under the next step only); what to do said once, in the bottom card, with a waiting step's 44 px "Add it ›" (not again in the strip); Next outlined only while another filled button of the page is on the screen with it, measured as the person scrolls (an always-open form far above leaves Next filled); "Show me where" only while the place is below the first screen, with a note of at most 12 words just under the top bar that leaves after 5 s or at the first scroll ("our guess" named only where a row carries the mark).
Changed: modules/overview/guide/frame.js (pathMode, showTarget, SAY_AT), core/app.js (frame.title), qa/flows/path-walk.js (selector)
Rule: a step has one name everywhere; nothing about the path is fixed to the bottom of the screen; the strip stays under about 80 px.

## 2026-11-26  Typing left behind is said on the next page
Finding: j2-F40: leaving by Next with a half-typed add form said nothing and the entry was not in the plan.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: leaving forward with a typed, unsaved form, the next page opens with one amber line, "Piano lessons ($90) on Your month was not added.", and "Go back and add it ›" (Back when just behind; the typing is put back) and "Let it go" ("Dropped. Nothing was added."). An edit names its row or box ("Mortgage payment: your change to $55 was not saved."; "Dropped. Mortgage payment stays as it was."). A form whose button saves nothing (a calculator's "See the answer", "Compare", "Work it out") is not said. One tap on Next leaves: the old red "tap again" warning stays only for boxes outside a form, which nothing carries. Back, Forward and a reload never show it.
Changed: core/place.js (unsavedOn, typedSummary, shortName, forgetPage), core/shell-words.js (unsavedWords, droppedWords, SAVES), core/app.js, modules/overview/guide/frame.js (the guard)
Rule: typing that would have gone into the plan is never lost silently, and is said once.

## 2026-11-26  A save's line is said once
Finding: j3-09: after Save settings the same 23-word sentence was on screen twice, the green line (first line under the top bar) and the bottom note.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a save's line partly under the top bar is brought to 12 px under it and no bottom note is drawn; a line too tall for that leaves a one-word bottom note, "Saved.". (A scroll-margin on .notice in core/ui/base.css would do the first part for every scroll; that file is not this track's.)
Changed: core/app.js, core/shell-words.js (SAVED_SHORT)
Rule: the same sentence is never on the screen twice.

## 2026-11-26  Text size in the menu
Finding: j4-01: larger text was five taps and a 1,400 px scroll away (System > Settings > Screen).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: right under "Hide amounts" (not at the menu's foot: the hide row moved to the top for the same reason on 2026-11-13), one quiet row "Aa Text size  A A A", each "A" drawn at the size it gives, Settings' own names as what a screen reader says, the size in use marked, one line at 390 px (two at 320 px with Largest), the same device setting; the menu stays open so the change is seen. Search "large print", "font", "hard to read" finds Settings.
Changed: core/app.js (textRow, its style inside the row and scoped to .nav-text), core/shell-words.js (TEXT_ROW)
Rule: the sizes have one name everywhere (Usual, Larger, Largest); a choice for this phone only never touches the plan.

## 2026-11-26  The first ten minutes: the seven questions fit a phone, forgive more, and keep Continue in sight
Finding: on a 390 x 844 phone Continue was below the first screen on most question screens (7 of 39 measured cases for the invented Riley and Ana and Bo had it on the first screen); "one question at a time" ran to two or three screens; a letter in a money box was dropped in silence ("8o000" became $8,000); typing pay switched off the assumed "A year"; Finish later asked first and scrolled its own button away; the mortgage's tax-and-insurance question left untapped counted as "No" (the payoff moved eight years); the first answer screen cheered over "not yet" tiles and put Next a screen and a half down (reviews j1, j2, p1, 2026-11-26).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Question 2 of 7" on the progress row, no emoji under 430 px, a tighter card; a chosen trio shrinks to one line "✓ I work  Change" (Q1's who-tiles only after a tap, since "Just me" is a default there); optional asks are quiet more.js parts shut until tapped ("Retirement plan at work?", "Any other money coming in?", the way to answer spending, a young worker's Social Security "We'll estimate it: about $X a month from 67  Change"); "Who pays you" became the quiet row "I work for myself"; no "Already retired" for someone who works; "alone or both?" not asked while each person has a box; pay of $12,000 or more with no How often turns "A year" on and says what that is a month; a letter in a money box is kept and said in red, Continue goes to it; Finish later always leaves and keeps the screen's typing for this tab; cards ask what is owed first, then "The minimum (about $X)" or "Type my own"; the spending help names the loans already counted, and a renter is asked the rent first; the emergency fund beside a debt at 10% or more says "one month of bills is enough for now. Pay the card first"; the untapped tax-and-insurance answer is "Not sure", drawn and saved; the first answer screen is Dashboard-like rows with one guess note, Next right under them and the remaining steps folded into "N more steps, about M minutes", with "No state tax yet" and "Add your state"; Get started says "7 quick questions, a few minutes, and you see where you stand", folds the tiles behind "One quick answer" and has one quiet exit "See an example plan first". After the critics' fixes (2026-11-27): the card's "Type my own" is the screen's own money box, opening empty with the cursor in it, beside "Minimum, about $X" as two pills of one size; a rate box keeps a letter and says it; Continue over a slip goes to the box itself (no amber notice); Finish later over a slip saves nothing on that screen and keeps it, and over a complete answer says "Saved: ..." on Get started and moves to the next question; "Question 2 has one thing left to tap."; self-employed reads "I work for myself, Change" with "Switch to: an employer pays me"; the estimated tax, a loan's owed/rate/year ("N more numbers") are quiet rows whose status follows their answer; Social Security is one quiet line for anyone under 55 not retired; spending has no ticked line, one quiet link "Easier to say what's left over each month?", the rent as a full-width box, and a whole month under the rent asked about in place; the emergency fund's debt line comes after the target, says "(our guess)" for a guessed rate and drops "then build to N" when covered; the first answer screen's waiting left-over is "Not yet. Needs your spending." with "Add it ›", and "Add your state ›" sits in the left-over row and opens question 1 on the state box; Get started's fold is "Or jump straight to one topic". After: the whole Continue button is on the first screen in 34 of 41 measured cases (7 before).
Changed: modules/overview/setup/view.js, modules/overview/start/view.js, core/ui/checks.js (moneyTypo), tests/ub-b1-questions.test.mjs
Rule: a question screen fits 390 x 844 with Continue on the first screen for a single household before anything optional is opened; a chosen one-of answer shrinks to one line with "Change"; an optional ask on a question is a shut more.js part that opens only for what it holds; a question left untapped saves what its own help says it does; a typed amount is never silently changed (a slip is kept and said in red under its box, and Continue goes to that box); a box that offers "Type my own" opens empty; a shut quiet row says its answer, never "optional" over one; a chosen chip is drawn like a chosen pill, never like the filled button.

## 2026-11-26  The numbers drawn (F-024): small pictures beside the figures
Finding: Net worth, Debts, Expenses and Goals had the numbers for a picture (the saved totals, each debt's months, each bill's share, each goal's progress) but drew almost none: the history was a 700 px list of dated rows, each debt's end only a clause in a dense row, the shares of spending a bar only when two bills shared a kind, and the goal bars had no words for a screen reader.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared helper, core/ui/spark.js, with three quiet pictures (a small line of points, a bar of shares, a progress bar), and on the four pages: the line of the saved totals inside the Net worth tile with the percent beside the change ("+$1,500 since 11/1/2026 (+0.5%)"; no percent above 100%, where the change is mostly accounts added since), the first date and "today" in small muted text under the two ends of the line (the line covers more time than the sentence), the dated totals one tap away in "Saved totals" (status "6, last 11/1/2026"); "When each debt ends" as a quiet row of bars on one scale (faded end = time the payoff plan saves; red end = a payment that alone never ends the debt; with a red end every bar shares the scale that leaves room for it, so each blue length is its months; the key names only the ends that are drawn; the shut status says "1 only on your plan" when a debt ends only through the plan); under each bill a trackless bar as long as its amount beside the biggest bill's (or bars by kind in "Where it goes", never both), and inside each of the two tiles "Bills you have to pay" / "Could be cut" a bar of that tile's own share of the month; a progress bar with words on every goal with an amount and on the "Saved so far" tile.
Critic round (a1, 2026-11-27): a two-tone bar under both expense tiles had no key and read as a progress bar (now one bar per tile); a bill's bar on a track read as "how much is paid" (now no track; the share written beside it was tried and dropped because it raised the first view's figure count, which may only go down).
Changed: core/ui/spark.js (new, tests/spark.test.mjs); modules/balance/net-worth, balance/liabilities, cashflow/expenses, goals/goals views, tests and READMEs.
Rule: a picture draws a figure the page already has; it adds no words to the first view (a new sentence replaces one or sits one tap away). It is drawn only when there is something to compare (two points, two parts), holds no text (so Hide amounts, the text size and a 320 px screen leave it whole), takes its colours only from base.css variables (one accent; green, amber, red only for good, attention, bad), and always says in words what it shows (role img and an aria-label, covered by Hide amounts). New pictures go through core/ui/spark.js, not hand-drawn bars.

## 2026-11-26  Printing a page (F-035)
Finding: the browser's Print on any page printed the app around it: the top bar, the menu (wide), every button, gray paper, cards cut across sheets.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one print block in core/ui/base.css: only the page prints, in ink on white, cards without shadow; the reports keep their own sheet. After the critics (a2-P2, P3, P4, P12): the page's name and the day print above the page ("Net worth · November 27, 2026", drawn by the shell from the top bar's title); cards flow across sheets and only small things stay whole (tiles, notices, table and list rows; a heading stays with what follows); a button that holds a row of the page (an account, a document) prints, only buttons of words do not; a card left with only its title and buttons, the words that lead into chips, and rows still being worked out (gray bars) do not print; each print rule with :has() stands alone, one :has() level, so a browser cannot drop it with another.
Changed: core/ui/base.css (@media print, last in the file); core/app.js and core/format.js (printTitle); tests/base-css.test.mjs.
Rule: Printing shows only the page, under its name and the day: no top bar, menu, scrim, buttons, chips or Next card, and no empty box where they were; light colours whatever the theme; cards flow, small things stay whole.

## 2026-11-26  "4 our guesses" on a folded part (F-037)
Finding: a folded part's status "4 our guesses" is not a sentence; a layperson asked "4 what?".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "4 we guessed" (one figure stays "our guess"). "4 boxes use our guess" was clearer still but is 21 characters (over the 20 a status may hold at 320 px) and two words more on every page that shows it (Rent vs buy and Big purchase are at their word budget).
Changed: core/ui/more.js statusOf; docs/OPTIONAL.md R25, R26; qa/first-view-lib.mjs STATE_OK; tests/more.test.mjs.
Rule: A part's guess status reads as a sentence after its title: "our guess" for one, "N we guessed" for more.

## 2026-11-26  Links inside a document (F-027)
Finding: on the builder page (system/docs) links inside the text ("MIT license", "AGENTS.md", "docs/PLAN.md") were 19 px tall.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inline padding on links in rendered documents, so each takes a 44 px tap while the text keeps its lines.
After the critics: a link in a table (smaller text) has 3 px more below, so it is 44 px too (a2-P11). And at 320 px, when Save brings the first wrong box up, the form's title comes with it when both fit on the screen ("Add an account" was cut under the top bar; a2-P7, core/ui/dom.js bringTo).
Changed: core/ui/base.css (.doc a, .doc td a); core/ui/dom.js (formHead); tests/base-css.test.mjs, tests/ui-kit-helpers.test.mjs.
Rule: A box brought up to be fixed comes with its form's title when both fit under the top bar.
Rule: A link inside running text keeps the line as it is and still takes a 44 px tap (padding on the inline link, more below than above).

## 2026-11-26  Proper names in the gray guesses row
Finding: "Some of this uses our guesses: social security at full retirement age." The row lower-cased every label, proper names included, on about ten pages.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a label is kept as written and only its first letter lowered, never when it starts with a proper name (Social Security, Medicare, Medicaid, Roth, Marketplace, Treasury), an acronym or a word with a digit.
Changed: core/ui/dom.js guessNoteNames; tests/ui-form-guess.test.mjs.
Rule: Words joined into a sentence keep proper names and acronyms as written.

## 2026-11-26  Round steps on a chart's side
Finding: lineChart cut its side in quarters of the top value: "789k, 1.6M, 2.4M, 3.2M", "23, 45, 68, 90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: steps of 1, 2, 2.5 or 5 times a power of ten (never under 1), the top label at or above the highest point, the step whose top leaves the least room above the line (on a tie 4 labels, then 5, then 3); a sixth label only when five or fewer would leave more than a quarter of the chart empty (Rent vs buy "0, 500k ... 2.5M" under a 2.06M peak, not "0, 1M, 2M, 3M"); a chart with nothing to draw labels only "0" (it read "0, 0.25, 0.5, 0.75, 1" dollars); labels of at most 5 characters, hidden amounts still hidden.
Changed: modules/retirement/charts.js (niceTicks, tickLabel); tests/charts.test.mjs.
Rule: A chart's side reads in round steps a person can add up in their head; the scale ends at the top label, and the lines use at least three quarters of the height when a sixth label allows it.

## 2026-11-26  Folds written by hand, drawn by the helper
Finding: "How steady is each job?" (Future pay), "More settings (stocks, tax, how much to take out)" and "What this answer rests on" (Will the money last?), "All the numbers" (Assumptions), the rules of thumb and the need year by year (Life insurance), "The last 12 months" and "Forms and records" (Side income) were hand-written folds: no status rule, no Settings tick, no place kept.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each is a part of core/ui/more.js with the same title and line; reading parts ("What this answer rests on", "Forms and records") open with "Show how answers are worked out" and are kept on the phone; parts with boxes are not.
Changed: the six views, their tests and READMEs; qa/first-view-lib.mjs PINNED_TITLES; tests/first-view.known.json (counts lowered).
Rule: No fold is written by hand: a view draws every fold with part(), parts(), rest() or links().

## 2026-11-26  Twelve empty boxes on Side income
Finding: with no month typed, "The last 12 months" opened with twelve empty boxes, and the tax tile read in three pieces ("$2,225 / This income adds / of tax a year: ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the boxes one quiet tap away while none is typed (open after their Save and while a few months wait for more), with one filled button in the card, "Type the last 12 months", that opens the row and puts the cursor in its first box (a2-P8: the way on was only the quiet row; the hero no longer repeats the instruction); one tile for the share to set aside and the year in one sentence: "This income adds about $2,225 of tax a year: set aside about $185 a month."
Changed: modules/career/side-income/view.js, README, test.
Rule: A row of empty boxes is not a first view: it waits one tap away until the person has something to type, and opens while an answer waits on it.

## 2026-11-26  A tile that says its answer twice
Finding: Rent or buy's tile read "not in 40 years / Buying pulls ahead / renting stays cheaper".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: drop the line under the tile when it repeats the value.
Changed: modules/property/rent-vs-buy/view.js, README, test.
Rule: A tile's line under the label adds something; when it would repeat the value, there is none.

## 2026-11-26  Social Security leads with the simplest way
Finding: with no figure yet the hero led with "Paste the earnings table from your ssa.gov account"; the form's first boxes were the age and a five-line paste box.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Type the monthly amount your Social Security statement shows at full retirement age, and pick the age you plan to start."; the amount box first, the age second; the earnings record and future earnings under "More details (optional)", open by itself when a record is on file. After the critic: while a record is on file the amount box says it is not counted and how to use it instead (a2-P1); Save with nothing to save saves nothing and says what to type (a2-P5); with no adults on file the hero says only what the page is for, over "Add the people in your home" (a2-P10).
Changed: modules/retirement/social-security/view.js, README, test.
Rule: A page that offers two ways to give a figure leads with the one a person can do from a paper they have; the other is one tap away, and a box the plan does not count says so at the box.

## 2026-11-26  "More on this" on a step of the path (Life insurance)
Finding: on the plan path's step "Check life insurance" the "More on this" card stood open under the page (first-view rule S16).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: links() from core/ui/more.js: one shut row on a step; off the path a card whose row asks "What else could go wrong?".
Changed: modules/insurance/life-needs/view.js, README, test; tests/first-view.known.json.
Rule: (already R6 / S16) On a step of a path, "More on this" is one shut row.

## 2026-11-27  Whose job is uneven (Future pay)
Finding: the row "How steady is each job?" read "1 average, 1 uneven" (it was "Ana: average, Bo: uneven"); an unnamed second adult's pick had no label (a2-P9).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: within the 20 characters a status may hold (R25), the jobs that are not average by name ("Bo: uneven"); a count only when even that is too long; an unnamed adult after the first is "Person 2" in the line and over the pick.
Changed: modules/career/human-capital compute.js (earnerNames, steadinessStatus), view.js, README, test.
Rule: A status that sums up people names who is different, not how many.

## 2026-09-15  <item>
Finding: <what was wrong, in plain words>
Options offered: A) ...  B) ...  C) Leave as is
Owner chose: B
Changed: core/ui/base.css, modules/x/y/view.js
Rule (if any): ...
```

## 2026-11-13  Text size and light or dark, by choice
Finding: the app's text was one size (15 px) and its colours followed the phone with no say in the app; a person who needs larger print, or who wants the app light on a dark phone, had no way. (Gap design 9; WCAG 2.2 SC 1.4.4 "Resize text", W3C Recommendation of 5 October 2023, read 2026-11-13.)
Options offered: none; the builder decided it from the gap spec without asking. The designer reviews it in the next design review.
Builder chose: inside Settings' shut row "Screen", under the hide tick, two rows of three chips: "Text size" (Usual, Larger, Largest: the base text 15, 17 and 19 px, every other size stepping up with it) and "Light or dark" (Like the phone, Light, Dark). The first chip of each is on for a new phone, and the app then looks exactly as before. A chip acts at once, says so in green, and the shut row says what is changed ("larger text", "dark", "2 changed"). On this phone only, never in the plan; the choice is in force before the first paint on the next open.
Changed: core/ui/base.css (the size steps, the dark tokens again under `:root[data-theme="dark"]`, the phone's dark only when Light was not chosen; with larger text a fold's status and a record's value may wrap), index.html (`<script id="look">`), core/look.js, modules/system/settings/looks.js
Rule: a new size goes in a `--fs-*` token, never a bare px, or it will not grow with the choice; a page's own dark colours belong under both `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`, as in core/ui/base.css. Boxes stay at 16 px or more and taps at 44 px in every size.

## 2026-11-13  Hide the amounts on screen: a row in the menu, a tick in Settings
Finding: the app shows every balance in large type; a person opening it on a bus, at a desk or beside a relative had no way to look something up without showing what they have. (Gap design 8.)
Options offered: none; the builder decided it from the gap spec without asking. The designer reviews it in the next design review.
Builder chose: (1) the menu's first row, right under "Find a page" and over a hairline: "Hide amounts", which reads "Show amounts" while they are hidden (it was first built as the last row, under the 18 topics, and a review the same day found it 1,400 px down the menu: a tap and a long scroll). Two taps from any page, with no scrolling; the menu closes, the page is seen with its amounts as dots ("$•••", the sign and a minus kept; percentages, dates, ages and counts stay; a chart keeps its shape and loses the figures along its side), and the bottom note says so in green. (2) Settings gains one shut row, third after Plan basics and "How much to show": "Screen", with the tick "Hide amounts on screen" inside; the shut row says "amounts hidden" while they are. Boxes a person types in keep their figure, and a printout shows the amounts (printing is deliberate). Off on a new phone, on this phone only, never in the plan; "Erase the copy on this device" shows them again.
Changed: core/format.js (maskAmounts, maskAxisLabel, setHidden, hidden), core/look.js (new), core/app.js (look.start, the menu's row), core/ui/base.css (.nav-look), modules/system/settings/looks.js (new), modules/system/settings/view.js
Rule: hiding is done on the screen, after a page has drawn, never in `money()`: the same function writes the helper's questions, downloaded files and printouts, which keep their amounts. The Settings row is named with one word because Settings' first view is at its allowed count on the empty plan (200 words); the gap spec's name for it, "How this phone looks", is the plainer one and needs that count raised to 210, which is the owner's or the lead's to allow. The row is a folded card drawn like Settings' other folded cards: one `part()` on Settings would make the first-view check refuse the page's own folds.

## 2026-11-13  How much to show: the owner's toggles, one card in Settings
Finding: the owner, verbatim, 2026-11-12: "Allow a user to have optionality of complexity. Default to less is more and allow more complexity or toggles"; 2026-11-13: "it should stay simple by default. There should be ways for you to upgrade the complexity and the depth of it". Every page now opens short with its detail in quiet rows; nothing let a person who wants more see more everywhere at once.
Options offered: none; the builder decided it from the simple-first spec (opt spec 1.5 and 3.6) without asking.
Builder chose: one short card, "How much to show", second in Settings after Plan basics: its title, two ticks and the line "On this phone only; your plan stays the same." Both ticks are off on a new phone, on this phone only, never in the plan: "Show how answers are worked out" (every "How this is worked out" and the "N more ..." rows the helper draws start open on every page; never a part with boxes, an item, the menu or an add form) and "Show every box in forms" (a form's "More details (optional)" starts open). Each acts at once, says in green what it opened, and is undone by the same tick; the rows a person opened by hand are counted there with "Shut them all"; "Erase the copy on this device" forgets all of it. Nothing on any page asks about it, and Help answers "Can I see everything at once?". The first view got longer here, on purpose, and only here: Settings by 24 words (189 to 213 with a plan, over its budget of 200; 175 to 199 on the empty plan) and Help by the question's 6; tests/first-view.known.json was raised for both (Settings 220 and 200, Help 310 on the empty plan); every other page's count may still only go down. If the owner wants Settings as short as before, the card folds behind one row "How much to show" (one tap more before a tick).
Changed: modules/system/settings/show.js (new), modules/system/settings/view.js, core/app.js (detail.init), modules/system/help/compute.js; before it, the last hand-written "How this is worked out" folds (Performance, Tax lots and harvesting, Required withdrawals, How much to take out, Roth conversions) were drawn through the helper so the first tick reaches every one.
Rule: the card says only what is true on every page. While two forms' "More details (optional)" (Goals, Quick answers) are drawn by hand, the forms tick's green line and Help say "most forms"; the Settings test fails when the last one goes, and the words lose "most" in the same change. A person who never ticks sees every page exactly as before.

## 2026-11-12  Simple first; more detail is there for whoever wants it
Finding: the owner, verbatim: "Continue and be aggressive with OPTIONALITY. Allow a user to have optionality of complexity. Default to less is more and allow more complexity or toggles. We want subtle optional complexity".
Options offered: none; the owner asked for it.
Owner chose: simple by default, with the detail one quiet tap away.
Changed: this entry and the design rule in AGENTS.md; the pages follow in their own commits (first the retirement pages of the 2026-11-11 request: "What this rests on", the left-over answer, Assumptions, pay the tax later or now, the pay stub and bank file readers).
Rule: the first view of a page, card or form shows the least a person needs: the answer, a few rows, one action. Everything else stays available, one tap away, behind a quiet fold or toggle in plain words ("2 more numbers", "Set my own numbers", "More options"), never a second filled button and never a wall of boxes. A simple choice comes before an exact figure (chips or presets first, "Type my own" opens the box). A folded part never hides something of the person's silently: when it holds a figure they changed, or an error, its summary line says so and an error opens it. Opening or closing anything never changes the plan. Deeper pages are reached by "Go deeper" links, not placed on the main path. (The builder's reading of the owner's sentence; the owner can tighten or loosen any part.)

## 2026-11-06  One path from Get started to Your plan, with Next at the end of every page
Finding: the owner, verbatim: "when a layman clicks on something to go navigate it, at the end of it, there should be a way to go to the next part and the next part and the next part, right? It should be very easy to follow a set of steps to go from point A to point B, where point B is the final plan with everything in it and all the result pages." Four phone walks (a young renter, a family, a household near retirement, a retired widow) found 41 dead ends, five separate "walks" that never met (Set up my plan, seven guides, the Dashboard's six steps, Monthly review, Next best action), and the finished plan (Plan summary) only through the menu.
Options offered: the build spec of 2026-11-06, revision 2 (one path of steps chosen by the household, Next at the bottom of every page, one new end page, "Your plan").
Owner chose: asked for it; built as specified.
Changed: modules/overview/start/view.js (first open: "Let's build your plan", one "Let's go", the eight tiles folded behind "Just want one answer?"; the hero follows the path: questions, "Step 4 of 7", "See your plan"), modules/overview/dashboard/view.js (the one filled button continues the path while it is under way: "Continue your plan: <step> ›", "See your plan so far ›"; "See your plan ›" once complete), modules/overview/guide/view.js ("Stop following this guide" is not shown for the path, whose All steps page says "Your plan"), modules/overview/setup/view.js (the last question's screen ends with "What's next" and a filled "Next: <step> ›"), modules/overview/plan/ (new page, "Your plan"). The frame (modules/overview/guide/frame.js) draws Next on every page.
Rule: every page ends with exactly one way on (Next on a step of the path, "Next result" after Your plan, or one quiet "Continue your plan" row), except the Dashboard, Get started, the questions and Your plan, which lead the way themselves. No Next bar is fixed to the bottom of the screen (it rides over the keyboard and covers the page's own buttons); a long page has "Done? Go to Next ↓" at the top instead. The path says "Step", the setup says "Question". Do not add a second menu, a stepper beyond the bar's track, or a new "walk": a new step is a step of the path.
Review changes (two independent reviews of the first build): "Your plan" says "not finished yet" (no check mark, no "ready") while any answer is missing, and holds back "What to do next" and "You're done for now" until the gaps are filled; the setup screens opened from a row of Your plan lead back to it ("‹ Your plan", and Save); the reveal's list numbers only the steps and ends on an unnumbered "Then: your whole plan on one page"; an empty reveal says "You're set up. The numbers come next."; the cushion step waits on the accounts it needs like the retirement step waits on Social Security; the "Add it" link is 44 px; the step bar is full on the last step; the Dashboard of a plan with only questions answered links to Your plan and says "about five minutes for those, about 20 for your whole plan".
Not yet done in this change: the 44 pages whose own "Next" card should be renamed "More on this" (a scripted heading change, one commit, waits), and the first screen of each step page in plain words (commit 3).

## 2026-11-06  The household's view (user view) is the default
Finding: the owner opened the app from GitHub and got the developer screen: the menu shows "soon" pages and "N of M ready", the Dashboard shows build phases, and a phone with no PC is offered "Ask a question" and "connect your device to the PC". Owner, verbatim: "What is the link for the user-facing screen? ... the link that I use with GitHub takes me into more of a developer screen, where if I go on the top left and click the three lines, it shows what's ready and not. And I want a user-friendly screen where I can just view what is user-facing." and "Just make sure a layman can easily understand and use the page." and "things like ask a question or connect your device to PC should not be defaulted on a phone that has no connection to a PC or a way to connect to a PC, right? That's not something a layman would understand."
Changed: the user view is the default. Menu, search and All pages list only ready pages (no "soon", no "N of M ready", no "Hide coming soon", no phases); builder pages (Diagnostics, Docs) are never listed; pages that need the PC or the AI helper are listed only while it answers; the Dashboard's "What is coming" card is not shown (it is kept exactly as it was in the build view). This is the owner's newer word on Dashboard round 1 Finding 3 ("leave as is for now, once built it won't exist"): that choice still holds for the build view. The build view comes back with Settings > Advanced > "Show what is still being built", or ?view=build (and ?view=user to leave it).
Do not undo: the household's view never shows build progress, "soon" pages, or PC / AI helper / sync wording; the build view is for whoever builds the app.
Also (review 2026-11-06): the topic "AI assistant" is now "Helpers"; the pages that work without the AI (Voice notes, Glossary, Document reader) have plain icons, not a robot; the menu's first list says "Start with" until a few pages were opened; the status pill says "Saved on your computer" (not "Saved on PC") in the household's view; footers say "your own devices".
Changed files: core/view.js (new), core/app.js, core/ui/placeholder.js, modules/overview/dashboard/view.js, modules/overview/pages/view.js, modules/system/settings/view.js, modules/system/help/view.js, modules/overview/start/view.js.

## Pass 4 summary, 2026-09-16 (after Phase 5), 2 rounds
The builder's `qa/smoke-all.mjs` now does the mechanical sweep (errors, overflow, tap targets) at the
start of each pass: 54 usable pages, all clean after this pass. Rounds: the eleven retirement pages
(shared chart helper redrawn at phone size, run-out years collapsed, method sources folded, Social
Security folded per person) and one leftover small link on Emergency fund. Skipped on purpose: Will
the money last? (compute claimed by the builder for Phase 6) and the tax pages the builder has
already marked usable but still holds claims on; both join the next pass.

## 2026-09-16  Pass 4, round 2: Emergency fund
Finding: the last sub-44 px tap target in the app, an inline "Update them there." link.
Options offered: A) outlined button "Update balances on Net worth"  B) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

## 2026-09-16  Pass 4 (after Phase 5), round 1: the eleven retirement pages
Reviewed all eleven with the sample household (smoke-all profile). Will the money last? is left untouched this pass: the builder has its compute claimed for a Phase 6 change.
Finding 1: chart labels were about 6 px on a phone (640-wide drawing shrunk to 360); an all-zero History result drew an empty chart with ticks "1 1 1 0 0".
Options offered: A) phone-size drawing (labels 11 px), capped at 560 px on desktop, a sentence instead of an empty chart  B) labels only  C) Leave as is
Owner chose: A
Changed: modules/retirement/charts.js (shared look-only helper), modules/retirement/historical/view.js

Finding 2: Year by year listed 27 identical "$0 ... short" rows after the money ran out.
Options offered: A) one collapsed row "2059 to 2085: nothing left; about $73,516 short every year"  B) fold by decade  C) Leave as is
Owner chose: A
Changed: modules/retirement/cash-flow/view.js

Finding 3: How much to take out carried academic tags on every method, said "runs out at 95" for a plan ending at 95, and placed "Use this one" inconsistently.
Options offered: A) tags into a "Where these methods come from" fold, "lasts to the end (95)", buttons on their own line  B) Leave as is
Owner chose: A
Changed: modules/retirement/withdrawal-strategy/view.js

Finding 4: Social Security opened both people's full forms at once.
Options offered: A) one fold per person, first open, the one just saved stays open; green Saved (already there)  B) confirmations only  C) Leave as is
Owner chose: A
Changed: modules/retirement/social-security/view.js

Noted for when the builder releases it: Will the money last? shares the chart fix already; its "Left in 2085 $0 - nothing" tile and the "retire" label will be checked next pass.

## Pass 3 summary, 2026-09-16 (after Phase 4), 4 rounds
Loop re-run from the Dashboard with the seeded plan plus imported transactions. The pages reviewed
in passes 1-2 held up (an automated sweep of all 34 usable pages: 0 tap targets under 44 px, no
horizontal overflow, no render errors). Changes: Expenses back to four tiles with next-year and
one-time costs as a sentence; ended rows on Expenses and Income read "ended"; the Import flow
shows results first with the column choices folded and an app-style file button; Categorise,
Budget and Rules got the green confirmations and folded add forms. Nothing declined; nothing
filed for the builder this pass. Phase 5 (retirement) scaffolds were appearing as the pass ended;
those pages join the queue when the builder marks them usable.

## 2026-09-16  Pass 3, round 4: Rules (with rules on file)
Finding: add form open under the list; silent saves.
Options offered: A) fold behind "+ Add a rule", green Rule added / saved / removed  B) Leave as is
Owner chose: A
Changed: modules/transactions/rules/view.js
Transfers: no findings.

## 2026-09-16  Pass 3, round 3: Categorise and Budget flows
Finding: picking a category and adding an envelope saved silently; Budget's add form stayed open.
Options offered: A) green confirmations on both ("Kroger Dayton filed under Groceries (2 transactions).", "Envelope added."), Budget's form folds behind "+ Add another envelope"  B) confirmations only  C) Leave as is
Owner chose: A
Changed: modules/transactions/categorize/view.js, modules/cashflow/budget/view.js

## 2026-09-16  Pass 3, round 2: Import flow (paste, preview, import)
Finding 1: five column dropdowns came before the results although the columns were found automatically.
Options offered: A) results first; columns behind "Columns worked out for you. Change them ›", open by itself when the date or amount column is missing  B) Leave as is
Owner chose: A
Changed: modules/transactions/import/view.js

Finding 2: the browser's raw file control.
Options offered: A) "Choose the file" button with the file name beside it (like the Statement reader)  B) Leave as is
Owner chose: A
Changed: modules/transactions/import/view.js

## 2026-09-16  Pass 3 (after Phase 4), round 1: Dashboard, drawer, Expenses, Emergency fund, Goals
Dashboard, drawer, Emergency fund, Goals: no new findings.
Finding 1 (Expenses): six tiles after the builder's additions.
Options offered: A) four tiles + one sentence for next year and one-time costs  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js

Finding 2 (Expenses, Income): ended rows still showed a grey monthly amount on the right.
Options offered: A) right column says "ended" / "not yet"  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js

## Pass 2 summary, 2026-09-15/16 (after Phase 3; Phase 4 landed mid-pass), 10 rounds
Re-ran the loop from the Dashboard with real data in the sandbox (retired-couple seed + a bank
import). Reviewed: Dashboard, drawer, All pages, Net worth, Settings, Docs, coming-soon, dark,
desktop, Ask the plan (now usable), Statement reader (new), and the ten Phase 4 pages.
Decisions: 24 accepted, 1 alternative chosen (Net worth keeps Edit/Delete on rows), 0 declined.
Filed for the builder: F-025 (assistant names pages that do not exist), F-026 (Bills lists ended
items). New shared pieces: `.stat-link` tiles, `button:disabled` look, the drawer's "Recent" list,
the Forecast balance chart (inline SVG pattern other pages can copy).
Left for later: the next phase's pages; a real bank file has still not been tried on Import.

## 2026-09-16  Pass 2, round 10: debt pages (Pay off debts, Credit cards, What lenders see; Mortgage and Refinance empty states read fine)
Finding 1: "3 yr 10 mo", "$75/mo required", "0.4 mo", "Debt-free by 7/15/2030", "100 more a month".
Options offered: A) spell them out ("3 years 10 months", "$75 a month required", "0.4 months", "Debt-free by July 2030", "$100 more a month") + green confirmations on Save plan / Use these numbers  B) Leave as is
Owner chose: A
Changed: modules/debt/payoff/view.js, modules/debt/credit-cards/view.js, modules/debt/ratios/view.js

Finding 2: a tiny "·" in the icon box of rows without a status.
Options offered: A) empty box  B) neutral symbol  C) Leave as is
Owner chose: A
Changed: modules/debt/payoff/view.js, modules/debt/ratios/view.js

## 2026-09-16  Pass 2, round 9: cash-flow pages (Bills, Forecast, Budget, Irregular expenses, Subscriptions)
Finding 1: "$650/mo" and cents on typed amounts on Bills and Irregular expenses.
Options offered: A) "a month" under the figure, whole numbers for typed amounts (bank amounts keep cents)  B) Leave as is
Owner chose: A
Changed: modules/cashflow/recurring/view.js, modules/cashflow/sinking-funds/view.js

Finding 2: the Forecast "Day by day" chart was 90 unlabeled bars.
Options offered: A) a balance line with the lowest day marked, month labels, a red band only below zero, touch readout  B) bars + labels  C) Leave as is
Owner chose: A. Built as inline SVG (2 px accent line, soft fill, 8 px marker, range gridlines, crosshair on touch/hover); the vertical range hugs the data so a dip is visible; the start balance is the first point so the marked low matches the tile.
Changed: modules/cashflow/forecast/view.js (balanceChart)

Finding 3: "What is expected" was one 90-day block with "(typed)" on every line.
Options offered: A) grouped by month, first month open, others folded, "(typed)" dropped, bank items say "from your bank"  B) drop "(typed)" only  C) Leave as is
Owner chose: A
Changed: modules/cashflow/forecast/view.js

Budget and Subscriptions: no findings. Filed F-026 for the builder: ended items (Old mortgage payment, Sam's old salary) still appear on Bills.

## 2026-09-15  Pass 2, round 8: Statement reader (new)
Finding 1: "No CSV from the bank?", "a model that can see images", "the status pill should say PC".
Options offered: A) plain rewrite (text in the round)  B) Leave as is
Owner chose: A
Changed: modules/transactions/statements/view.js

Finding 2: the browser's raw file control; no camera shortcut on a phone.
Options offered: A) "Choose a PDF or picture" + "Take a photo" buttons with the file name beside them  B) one button  C) Leave as is
Owner chose: A
Changed: modules/transactions/statements/view.js

Finding 3: "Read the statement" looked active with no file chosen.
Options offered: A) visibly disabled until a file is picked; "Reading... this takes a minute or two for a photo" while working  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (button:disabled), modules/transactions/statements/view.js
Rule: disabled buttons look disabled (base.css does it for every button).

## 2026-09-15  Pass 2, round 7: Ask the plan (now usable)
Finding 1: answers showed raw formatting marks (**bold**, *italic*).
Options offered: A) render bold, italic, lists and paragraphs; file the made-up page names for the builder  B) strip the marks  C) Leave as is
Owner chose: A (F-025 filed: give the model the real page names)
Changed: modules/ai/assistant/view.js (formatAnswer, escaped first)

Finding 2: the intro and suggestion chips stayed above the chat after the first question.
Options offered: A) intro shrinks to one line, chips fold behind "Suggestions", newest answer scrolled into view  B) scroll only  C) Leave as is
Owner chose: A
Changed: modules/ai/assistant/view.js

## 2026-09-15  Pass 2, round 6: Docs, coming-soon page, dark mode, desktop
No new findings. Consistency fix from round 4: the dashboard's Net worth tile also says "saved today" when the last snapshot is today.
Changed: modules/overview/dashboard/view.js

## 2026-09-15  Pass 2, round 5: Settings
Finding 1: "Last changed ... Nothing saved yet" on an empty plan.
Options offered: A) "No accounts or entries yet." until there is something  B) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js

Finding 2: the access-token help sounded optional although the PC now requires one.
Options offered: A) "Your PC asks for one. On the PC, run Show-Token to see it, then type it here once." when the PC reports it requires a token  B) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js

## 2026-09-15  Pass 2, round 4: Net worth with data
Finding 1: with eight accounts, sixteen Edit/Delete buttons in a column.
Options offered: A) tap the row to edit, Delete inside the form  B) keep both buttons, smaller, right-aligned on the name line  C) Leave as is
Owner chose: B (buttons keep the 44 px height with narrow padding; balance moves to the second line)
Changed: modules/balance/net-worth/view.js, core/ui/base.css (.records .rec-actions)

Finding 2: "Save today's totals" gave no confirmation and the tile then read "+$0 since today".
Options offered: A) green "Today's totals saved." + "saved today" on the tile  B) confirmation only  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js

## 2026-09-15  Pass 2, round 3: All pages
Finding 1: rows with their own icon were indented, the rest hugged the left edge.
Options offered: A) small icon on every row (own or topic's), titles aligned  B) no row icons  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js, core/ui/base.css (.page-list .ic-sm)

Finding 2: builder/finance words in descriptions: "r/personalfinance flowchart", "DIME", "xlsx or csv or JSON", "CSV file".
Options offered: A) rewrite those (wording in the round)  B) Leave as is
Owner chose: A
Changed: purpose in modules/overview/next-best-action, insurance/life-needs, reports/export, transactions/import, transactions/statements (module.js) and docs/MODULE_CATALOG.md; npm run registry

## 2026-09-15  Pass 2, round 2: menu drawer
Finding: "Ready now" listed the first 8 ready pages in topic order; the most-used pages fell behind "All 24 ready pages".
Options offered: A) "Recent": the 8 pages opened last on this device, Dashboard always first (falls back to today's list before anything is opened)  B) fixed short list  C) Leave as is
Owner chose: A
Changed: core/app.js (nav.recent in the saved nav state; recorded in show())

## 2026-09-15  Pass 2 (after Phase 3), round 1: Dashboard with data
Finding 1: "Start here" never changed once the plan had data.
Options offered: A) after the first account: "What to do now" with Needs attention (live count), Import a bank file, Ask a question  B) hide once all steps done  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js (uses computeOf("overview/alerts"))

Finding 2: six struck-through steps stayed on screen after setup was complete.
Options offered: A) one folded line "all 6 steps done ✓"  B) hide the card  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js

Finding 3: money tiles were static; Goals said "see Goals".
Options offered: A) tiles open their pages with a chevron; Goals reads "1 reached, 2 behind"  B) wording only  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js, core/ui/base.css (.stat-link, .stat-chev)

## Session summary, 2026-09-15 (design review, 19 rounds)
Reviewed on a 390 px phone, then dark mode and 1280 px desktop: Dashboard, menu drawer, All pages,
Net worth, Settings, Docs, coming-soon pages, shell pieces, People, Emergency fund, Debts, Income,
Expenses, Goals, Assumptions, Needs attention, Ledger, Categorise, Where the money goes, Rules,
Categories, Transfers, Duplicates, Import, Income statement.

Decisions the owner made (all recorded below, newest first): 46 accepted, 1 declined (the ten-phase
list stays on the dashboard "for now, once built it won't exist"). Tester items closed: F-002,
F-004, F-005, F-006, F-008, F-011, F-016 (F-010 was solved by the Settings round). Filed for the
builder: F-012 (Ask the plan is a stub: plain wording, chat feedback), F-023 ("Savings / MMF" label).

Rules that came out of it (also in AGENTS.md "Design rules"): tables become stacked records on a
phone; big figures go through ui.stat; a page with data folds its add form behind "+ Add another
..."; every save/add/remove confirms in green and errors say what to do (kept across the shell
re-render via a module-level `pending`); technical sections are folded last; text on a filled
accent element is var(--on-accent); 44 px tap targets everywhere (verified with qa.smallTargets).

Bugs fixed on the way (not design choices): ui.form prefilled percent fields with the stored
fraction (editing an existing rate silently failed); a round-5 change of mine had stacked the
builder's .page-list rows (fixed in round 9).

Left for later: Statements (transactions/statements) once the builder finishes it; the "Ready now"
list will need revisiting when most pages are ready; Docs purposes still carry a few builder words
("r/personalfinance flowchart"); the dashboard's phase list wording lives in core/phases.js
(builder's file) if the owner ever wants it plainer.

## 2026-09-15  Categories, round 19 (phone); Rules, Transfers, Duplicates reviewed, no findings
Finding: thirty rows each saying "not used yet", plus the open add form: five screens.
Options offered: A) count only when used, add form folded behind "+ Add a category"  B) fold the form only  C) Leave as is
Owner chose: A
Changed: modules/transactions/categories/view.js

## 2026-09-15  Transactions, round 18 (Ledger, Categorise, Where the money goes; phone)
Finding 1: Ledger opened with a full screen of four stacked filters.
Options offered: A) totals first, filters folded behind a "Showing: all months · all accounts · all categories" row that stays open while a filter is set  B) filters in two rows  C) Leave as is
Owner chose: A
Changed: modules/transactions/ledger/view.js

Finding 2: uncategorised rows said it twice (pill + "Uncategorised" in the grey line).
Options offered: A) pill only  B) Leave as is
Owner chose: A
Changed: modules/transactions/ledger/view.js

Finding 3: counts as "2×" pills.
Options offered: A) "2 transactions" / "1 transaction"  B) "2 times"  C) Leave as is
Owner chose: A
Changed: modules/transactions/categorize/view.js, modules/cashflow/spending/view.js

Reviewed without findings: Import (empty state), Income statement (empty state).

## 2026-09-15  Assumptions, round 17 (phone); Needs attention reviewed, no findings
Finding 1: every field carried a paragraph of sourcing; four screens long.
Options offered: A) one plain line + "Default: 3%" per field, all sources in one fold at the end  B) fold each paragraph  C) Leave as is
Owner chose: A (plain lines live in the view's PLAIN table; compute.js sources are untouched and shown in the fold)
Changed: modules/system/assumptions/view.js

Finding 2: a "not yet" tile posing as a number and two filled buttons.
Options offered: A) review status as a notice, one filled "Save and mark as reviewed" (saving is reviewing), Reset outlined, green confirmation  B) two buttons, Save outlined  C) Leave as is
Owner chose: A
Changed: modules/system/assumptions/view.js

## 2026-09-15  Expenses and Goals, round 16 (phone)
Finding 1: the settled rules (fold the add form, "Edit ›" rows, green confirmations) had not reached these pages.
Options offered: A) both pages  B) Expenses only  C) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/goals/goals/view.js

Finding 2: "$650/mo" on every Expenses row; "needs $1,993/mo · you put in $200/mo" on Goals.
Options offered: A) same as Income: amount on top, "a month" / "one time" under it; Goals reads "needs $1,993 a month; you put in $200"  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/goals/goals/view.js

Finding 3: "Roof fund points to an account that no longer exists." with nothing to do about it.
Options offered: A) the goal name in the warning is a tap that opens its form + "Tap it to pick another." + a "check account" pill on the row  B) pill only  C) Leave as is
Owner chose: A
Changed: modules/goals/goals/view.js

## 2026-09-15  Income, round 15 (phone)
Finding 1: the settled rules (fold the add form, "Edit ›" on rows, green confirmations) had not reached this page.
Options offered: A) all three  B) Leave as is
Owner chose: A
Changed: modules/cashflow/income/view.js

Finding 2: right-hand amounts read "$3,500/mo"; a one-time "$15,000" looked monthly.
Options offered: A) amount on top, "a month" / "one time" in small text under it, caption dropped  B) inline "a month"  C) Leave as is
Owner chose: A
Changed: modules/cashflow/income/view.js

Note: the Social Security row icon shows as the letters "US" in these screenshots because Windows has no flag emoji; phones show the flag.

## 2026-09-15  Debts, round 14 (phone)
Finding 1: an empty card said "Tap a debt above..."; rows gave no tap hint; Save showed nothing.
Options offered: A) "Edit ›" on each row, the form opens inside the list card, green "Saved X." / "Cleared X."  B) Edit + Saved only  C) Leave as is
Owner chose: A
Changed: modules/balance/liabilities/view.js

Finding 2: "$75/mo · gone by 7/15/2030".
Options offered: A) "$75 a month · paid off by July 2030"  B) spell out /mo only  C) Leave as is
Owner chose: A
Changed: modules/balance/liabilities/view.js

Bug found while verifying (not a design choice): `ui.form` prefilled percent fields with the stored fraction (0.219) instead of 21.9, so editing any existing rate failed validation silently. Fixed in core/ui/dom.js (percent fields now show x100); modules/system/assumptions/view.js stopped pre-multiplying so it does not double. Income and Goals percent fields get the fix for free.

## 2026-09-15  Emergency fund, round 13 (phone; tester F-016)
Finding 1 (F-016): the "covered" sentence quoted the target months instead of the real runway.
Options offered: A) both numbers and the amount above target  B) fix the number only  C) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

Finding 2: four money tiles came first; the fund verdict was the second card.
Options offered: A) fund card first with "26 months covered" as the headline, tiles after  B) months tile first  C) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js (scoped .fund-head style inside the page)

Finding 3: months showed one decimal.
Options offered: A) whole months; one decimal only under 2 months  B) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

Noted for the builder (F-023): the account-type label "Savings / MMF" is an abbreviation on screen; labels live in net-worth compute.js.

## 2026-09-15  Desktop widths, round 12
Reviewed People and Docs at 1280 px (dashboard, All pages, Net worth, Settings were checked wide in their own rounds).
Finding 1: Docs text ran about 150 characters per line.
Options offered: A) cap text at ~78 characters, code and tables keep the full card  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (.doc > * max-width)

Finding 2: the menu's "Ready now" list grows with every finished page (18 today, heading for 150).
Options offered: A) cap at 8 + "All N ready pages ›" to All pages filtered to Ready  B) drop the list above 12 ready  C) Leave as is
Owner chose: A
Changed: core/app.js (buildNav), core/ui/base.css (.nav-more)

## 2026-09-15  Dark mode, round 11 (phone)
Reviewed dashboard, drawer, Net worth, Settings in dark mode; only one finding.
Finding: filled accent elements (buttons, next-step number, current phase, selected chip, chat bubble) were white on light blue, about 2.6:1.
Options offered: A) near-black text on the same light-blue fill in dark mode (new token --on-accent)  B) deeper blue fill with white text  C) Leave as is
Owner chose: A
Changed: core/ui/base.css (--on-accent; every `background: var(--accent)` fill uses it)
Rule: text on a filled accent element is `var(--on-accent)`, never a hard-coded #fff.

## 2026-09-15  Shell pieces, round 10 (phone)
Finding 1: the status pill said "PC" / "This device" with the meaning in a hover tooltip, 32 px tall.
Options offered: A) "Saved on PC" (green) / "Phone only" (orange) / "Sandbox", 44 px  B) height only  C) Leave as is
Owner chose: A
Changed: core/app.js (refreshStatus), core/ui/base.css (#status)

Finding 2: pills used 10-11 px text.
Options offered: A) 12 px text, 20 px tall everywhere incl. the drawer's SOON  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (.pill, .nav-link .soon)

Finding 3: first load showed a bare "Loading..." and a pill saying "starting".
Options offered: A) centred icon + "Financial Planner" + "Opening your plan..." and "Connecting..." in the pill  B) reword only  C) Leave as is
Owner chose: A
Changed: index.html, core/ui/base.css (.booting)

## 2026-09-15  People, round 9 (phone; tester F-011)
Regression fixed first: round 5 moved the row layout of `.page-list li` onto the All-pages link, which stacked the builder's People rows (icon / name / Edit on separate lines). `.page-list li` is a flex row again; a row whose only child is `.row-link` hands the layout to the link.

Finding 1 (F-011): a future birth date showed "age -73".
Options offered: A) "not born yet"  B) hide the age line  C) Leave as is
Owner chose: A
Changed: modules/household/people/view.js

Finding 2: the settled rules (fold the add form once there is data; green confirmations) had not reached this page.
Options offered: A) both  B) confirmations only  C) fold only  D) Leave as is
Owner chose: A. "+ Add another person" and the open form live inside the Household card; "Bo added." / "Changes saved." / "Ana removed." / "Saved." under the tax choices.
Changed: modules/household/people/view.js

Finding 3: the "Two adults but the tax filing status is Single" warning sat at the top, the choice at the bottom.
Options offered: A) "Change it" becomes a tap that scrolls to the Taxes card  B) move Taxes above the form  C) Leave as is
Owner chose: A
Changed: modules/household/people/view.js

## 2026-09-15  Coming-soon page, round 8 (phone)
Finding 1: "Save notes" showed no confirmation (the grey "Saved." was wiped by the re-render).
Options offered: A) green "Notes saved." / "Notes cleared." kept across the refresh  B) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Finding 2: a "For the builder: starting point ..., catalog key ..." line was printed on screen.
Options offered: A) remove it (stays in catalog + README)  B) fold behind "For builders"  C) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Finding 3: the phase line quoted the whole phase blurb in builder words.
Options offered: A) "Part of Retirement. Comes in build phase 5 of 10."  B) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Skipped: Ask the plan (ai/assistant) is a catalog stub, outside the designer's lane; wording findings filed as F-012 for the builder.

## 2026-09-15  Docs, round 7 (phone)
Finding 1: fourteen stacked buttons with file names in capitals filled the first screen.
Options offered: A) one "Which document" dropdown with plain names, "For you" first then "For builders"  B) chips in one scrolling row  C) Leave as is
Owner chose: A. Names: What the tester found, What you decided, What changed, Build phases, Phone at home and away, About this app; builders: How to edit this project, The blueprint, Module contract, Data model, Every page (module catalog), Open-source starting points, What is inside each vendored clone, Three sessions, one folder.
Changed: modules/system/docs/view.js

Finding 2: wide code boxes and tables scrolled sideways with no hint; the card title repeated the document heading.
Options offered: A) fade on the right edge while there is more + drop the duplicate title  B) drop the title only  C) Leave as is
Owner chose: A. Table cells also got a 14-character minimum so the catalog scrolls instead of wrapping into very tall rows.
Changed: modules/system/docs/view.js, core/ui/base.css (.scroll-hint, .doc td)

Finding 3: a long document ended with nothing.
Options offered: A) "Back to top" + the picker again at the end  B) "Back to top" only  C) Leave as is
Owner chose: A
Changed: modules/system/docs/view.js, core/ui/base.css (.doc-foot)

## 2026-09-15  Settings, round 6 (phone)
Finding 1: 154 page checkboxes with "default" pills in wrapping tiles, eight screens long.
Options offered: A) one fold per topic ("8 of 8 on"), pills only when a page was switched  B) one page per line, no pills  C) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js, core/ui/base.css (.fold, .folds, .toggle-row)

Finding 2: PC server and AI setup came first; Plan basics last.
Options offered: A) Plan basics, Pages, Your data, then "PC connection" and "AI assistant" folded with a one-line status  B) move Plan basics up only  C) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js, core/ui/base.css (.fold-card)

Finding 3: developer wording (FROM the server, planner.properties, auth.token, Active source, Schema v1, netWorthHistory, Export plan (JSON), Reset this device's copy).
Options offered: A) plain rewrite (preview in the round)  B) three button names only  C) Leave as is
Owner chose: A. New names: PC connection / PC address / "blank = where this page came from" / "only if you set one up on the PC" / Test the connection; AI assistant / "Ollama on the PC" / "Another service (OpenAI-compatible)" / Show available models; Your data / Download a copy / Restore from a copy / Erase the copy on this device; section counts in plain names ("net-worth snapshots", "income sources").
Changed: modules/system/settings/view.js

Finding 4: saves showed bare grey text or nothing (Plan basics); errors looked like successes.
Options offered: A) green "Saved." notices everywhere, red errors that say what to do  B) Plan basics only  C) Leave as is
Owner chose: A. Because the shell re-renders after every store.update, a confirmation is kept in a module-level `pending` and shown by the next render (rule below).
Changed: modules/system/settings/view.js, core/ui/base.css (.out:empty)
Rule: every save/add/remove confirms with a green notice; errors are red and say what to do next.

## 2026-09-15  Tester items, round 5 (F-005, F-006, F-008)
F-005: menu links (40 px), the "Hide coming soon" toggle (36 px) and small row buttons (34 px) were under the 44 px rule.
Options offered: A) all three to 44 px  B) links and toggle only  C) Leave as is
Owner chose: A. The All-pages filter chips and phase dropdown (36 px) fall under the same rule and were raised too; `qa.smallTargets(44)` is now 0 on All pages with the drawer open and on Net worth.
Changed: core/ui/base.css (.nav-link, .nav-soon-toggle, button.small, .chip), modules/overview/pages/view.js (select height)

F-006: on All pages only the title word opened a page.
Options offered: A) whole row is the link  B) chevron, title-only link  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js, core/ui/base.css (.page-list .row-link)

F-008: an overdrawn asset showed as a positive amount in the accounts list.
Options offered: A) "-$500" in red like a loan  B) sign only  C) Leave as is
Owner chose: A (uses compute's countedBalance so the row and the totals agree)
Changed: modules/balance/net-worth/view.js

## 2026-09-15  Net worth, round 4 (phone; tester F-002 and F-004)
Finding 1 (F-002): the Accounts table was cut off on a phone; balance and Edit/Delete were off the right edge.
Options offered: A) stacked record per account under 720 px, table on desktop  B) keep the table with a swipe hint  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js, core/ui/base.css (.records, .only-wide / .only-narrow)
Rule: tables become stacked records on a phone (see AGENTS.md "Design rules").

Finding 2 (F-004): a huge figure split mid-digit across two lines in a stat tile.
Options offered: A) long figures step down a size and wrap only after a comma  B) wrap at commas only  C) Leave as is
Owner chose: A
Changed: core/ui/dom.js (stat), core/ui/base.css (.stat-value.long / .xlong)

Finding 3: the six-field add form stayed open under the list on every visit.
Options offered: A) fold it behind "+ Add another account" once accounts exist  B) move it below Over time  C) Leave as is
Owner chose: A (first visit with no accounts keeps the form open; Edit opens it filled in; Cancel folds it)
Changed: modules/balance/net-worth/view.js

Finding 4: "Invested for later" read "$0 pre-tax, $0 tax-free, $0 taxable" at zero.
Options offered: A) plain words at zero, $0 parts hidden otherwise  B) hide the tile until something is invested  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js (investedLine)

## 2026-09-15  All pages, round 3 (phone)
Finding 1: page descriptions were cut off after two lines with an ellipsis.
Options offered: A) full sentence  B) three lines  C) Leave as is
Owner chose: A
Changed: core/ui/base.css (.page-list .d no longer clamped; rows align to the top)

Finding 2: the count line said "4 pages across 18 topics" while searching; no result said "No pages match."
Options offered: A) "4 pages match "roth"" and a friendlier no-result card with example words  B) hide the line while searching  C) Leave as is
Owner chose: A (the count line is blank when nothing matches, so the card is the only message)
Changed: modules/overview/pages/view.js

Finding 3: planned pages carried a pill that only said "phase 9".
Options offered: A) "soon · phase 9"  B) "coming soon"  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js

Finding 4: every row repeated the topic's icon.
Options offered: A) icon only when the page has its own  B) smaller icons always  C) Leave as is
Owner chose: A. Rows with an own icon are indented a little more than the rest; if that ragged edge bothers the owner, option B is the fallback.
Changed: modules/overview/pages/view.js

Noted for a later wording round: some purposes still carry builder words ("r/personalfinance flowchart", an advisor's product name); purposes are in the designer's lane.

## 2026-09-15  Menu drawer, round 2 (phone)
Finding 1: searching "tax" listed topics that only mention tax in a description before the Taxes topic; a word with no match showed an empty drawer.
Options offered: A) rank page-name hits, then topic-name hits, then description hits + a "No page matches" line with a link to All pages  B) message only  C) Leave as is
Owner chose: A (ties break on topic-name match, then number of hits)
Changed: core/app.js (buildNav), core/ui/base.css (.nav-empty)

Finding 2: the "Show pages that are coming soon" checkbox sat below all 18 topics.
Options offered: A) small "Hide/Show coming soon" button on the topics header  B) checkbox above the search box  C) Leave as is
Owner chose: A. The header was shortened from "Everything, by topic" to "By topic" so both fit in the 272 px drawer; the "N of M pages ready" line stays at the bottom.
Changed: core/app.js, core/ui/base.css (.nav-section-row, .nav-soon-toggle)

Finding 3: topic rows said "2 ready" or "7 soon", hiding the size of the topic.
Options offered: A) "2 of 8 ready" when any page is ready, "7 soon" otherwise  B) ready counts only  C) Leave as is
Owner chose: A (search results keep the short "N ready"/"N soon" of the matches)
Changed: core/app.js

Finding 4: nothing visible said how to close the open drawer.
Options offered: A) the menu button turns into a cross while open  B) a Close row inside the drawer  C) Leave as is
Owner chose: A
Changed: core/app.js (setToggleIcon)

## 2026-09-15  Dashboard, round 1 (phone)
Finding 1: pages that fail to load showed a red box of developer messages with web addresses running off the phone's edge, above the plan.
Options offered: A) plain sentence + "Show details" expander  B) plain sentence only, details in console  C) Leave as is
Owner chose: A
Changed: core/app.js (broken-page notice), core/ui/base.css (.notice-details)

Finding 2: the welcome card led with a 4 % progress bar and "6 of 146 pages ready", software progress before money.
Options offered: A) hero says "Start by adding your accounts. It takes about five minutes."; bar + count move to "What is coming"  B) keep bar, drop the count  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js

Finding 3: "What is coming" is ten build phases with builder words, more than half the phone screen.
Options offered: A) collapse to current + next phase with "Show all"  B) one line + link  C) Leave as is
Owner chose: C, "leave as is for now, once built it won't exist". Do not re-propose.

Finding 4: the six setup steps read as plain text and the page had no filled button.
Options offered: A) chevron on every step row + one filled button "Do step N: ..." under the list  B) chevrons only  C) make the first Start-here card filled  D) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js (whole row is the link; short button labels kept in the view), core/ui/base.css (.steps .chev, .step-link, .steps-cta)

## 2026-09-15  Baseline before the review loop
The owner printed the first dashboard (a wall of 153 links, "$0" tiles, a status pill that
overflowed the phone screen) and asked for a layperson's design. The redesign that followed
is described in `docs/PLAN.md` section 13 and `CHANGELOG.md`. Principles the owner has
already confirmed by that review: plain words on screen, see the real page before calling
it done, fewer things per screen, phone first.
