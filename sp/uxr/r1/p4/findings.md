# p4 findings (Debt and Household page audit), app at d36c246, started 2026-11-26

## Running notes (empty plan survey, 390 px)
- Empty-state buttons are inconsistent across the debt pages: payoff "Add your debts", credit-cards "Add a card", mortgage "Add the mortgage", refinance "Add the mortgage", consolidation filled button reads just "Debts", student-loans filled button reads just "Accounts".
- Same place called three names: "the Net worth page" (credit-cards, mortgage), "Accounts" (consolidation, student-loans), "Debts page"/"Debts".
- debt/ratios empty: "Most of these need your income first, then your debts." ("these" = nothing on screen).
- household/life-events: six tiles measured as filled buttons.
- household/calendar empty: no headline; three period chips + "Add it" measured as filled.
- household/documents title in the top bar: "Document vault index".

## Findings so far (first views, 390 px light; shots/M-<page>.png = empty | renterDebt | family side by side)

### p4-consol-renter-heloc (sev 4, one, S) debt/consolidation offers a home-equity line to a renter
Riley (renterDebt) owns no home; the page lists "Home-equity line $2,264 cost / $201 a month, debt-free in 5 years" as one of four ways. shots/M-debt_consolidation.png. Fix: drop the row when the plan has no home (property/home or a mortgage account); or grey line "Home-equity line: needs a home you own."

### p4-consol-no-answer (sev 4, one, M) debt/consolidation has no headline sentence, no action, assumed offers shown as fact
First view = two tiles "$9,800 Rolled together / 3 debts at 26.9% on average" and "$5,754 Saves / 0% balance-transfer card against paying as now". The rates behind "Saves" are the app's guesses (fold "The offers / rates and fees" shut) yet the tile says "Saves". Family: "Rolled together / 1 debt at 23.9% on average". No button, no "More on this". Menu/top-bar title "Consolidation" (jargon) vs h1 "Roll debts into one". Decimal years "debt-free in 4.4 years" (siblings: "3 years 8 months"). "566 a month would clear it" has no $.

### p4-mortgage-headline (sev 3, one, M) debt/mortgage headline is the title again; a one-line card sits above the what-if
h1 "Mortgage"; then card "How the years left were worked out / The years left come from the balance and payment you gave us."; what-if boxes have no button and the results are a screen lower. shots/M-debt_mortgage.png

### p4-mortgage-renter-empty (sev 3, few, S) Mortgage/Refinance tell a renter to "Add the mortgage"
renterDebt (a renter): "Mortgage / Add the mortgage as an account on the Net worth page (type Mortgage) and give it a rate and payment on the Debts page." + filled "Add the mortgage". Kids' money does it right: "This page is for families with children".

### p4-ratios-30pct (sev 3, few, S) "gets you under 30%" on What lenders see never says 30% of what
Headline is "21% of your income going to debts"; next line "$6,350 less on the cards gets you under 30%: about March 2030 at what you pay now." 30% is card-limit use, a different measure; reads as nonsense next to 21%.

### p4-payoff-ticks (sev 3, one, S) green check marks beside debts that are years from paid
"When each debt ends": "✅ Visa card August 2029", "✅ Mortgage March 2039". Green = good/done. shots/M-debt_payoff.png. Also the list is in pay-first order not date order (family: Visa July 2028, Mortgage March 2039, Car loan February 2030).

### p4-cards-row-layout (sev 2, one, S) Each card: the amount takes a full-height right column, squeezing text and the fold into ~340 px
shots/M-debt_credit-cards.png: "$4,500" sits alone at right; "Pay more, or move this balance to a 0% card" wraps to two lines.

### p4-empty-two-pages (sev 3, few, M) debt empty states send the person to two other pages with builder words
"Add your cards as accounts (type Credit card) on the Net worth page with what you owe, then their rate, minimum payment and credit limit on the Debts page." Buttons: "Add a card", "Add the mortgage", "Debts" (filled, a page name), "Accounts" (filled, a page name). Same page is "the Net worth page" on two and "Accounts" on two.

## debt/payoff — walked (renterDebt): type 200, Save, bad input, folds, add/remove a one-time payment, reload
Works: headline changes on blur ("With what you typed below. Save the plan to keep it."), green "Plan saved: ...", lump sum "Saved. Debt-free by June 2029 now, instead of September 2029.", "Removed: ... Undo", survives reload. No census problems, sw=390.
### p4-payoff-stale-ok (sev 2, app?, S) the old green "Plan saved: $200 a month ..." stays on screen under Save while the box above is red "Type an amount in numbers, like 4,500." shots/M3-payoff.png (left)
### p4-payoff-hero-dense (sev 2, one, S) hero sentence carries 5 figures: "$720 a month ($670 required, $50 more from this plan), highest interest rate first: 3 years 8 months and $7,799 of interest." (R4: at most three figures)
### p4-payoff-two-extras (sev 3, one, S) family: hero says "$210 extra set on the Debts page" while the box "Extra each month, on top of the $2,790 you pay now" is empty: two places hold "extra".
### p4-form-button-gap (sev 1, app, S) the filled button sits flush under the last help line (Save plan, Save on credit score, Compare): 0-4 px gap. core/ui/base.css form actions.
SCORE debt/payoff 4: a clear date headline, live what-if, Undo; the dense hero sentence and the green ticks hold it back.

## debt/credit-cards — walked (renterDebt + blank): per-card fold, 0% fold, free-help fold, add first card, add another
Works: "+ Add another card" opens Net worth scrolled to "Add a credit card" with the box focused; after adding, "Travel card added. [Back to Credit cards ›] [Next: its rate and payment ›]"; a card with no rate shows "No rate or payment yet: Travel card. [Add Travel card's rate and payment ›]". Back restores the scroll place (811).
### p4-cards-hero-long (sev 3, one, S) hero = ~75 words, 8 figures, three paragraphs; the one instruction ("Put extra money on the Visa card first: it costs the most (29%).") is last. shots/M-debt_credit-cards.png
### p4-cards-fold-status (sev 2, one, S) fold "Moving a balance to a 0% card" has the status "tight month" (renterDebt) / "15 months, 3% fee" (family): "tight month" explains nothing shut; the useful sentence inside is "Clearing all three in 15 months takes about $673 a month, $353 more than you pay on them now, and your month has about $3 to spare."
### p4-cards-add-3pages (sev 3, one, M) a first card takes three pages (Credit cards -> Net worth form -> Debts form -> back) and the Net worth hero talks about net worth while the person is adding a card.
SCORE debt/credit-cards 3: the numbers are right and useful but the first screen is a wall of sentences and each card's text is squeezed into a narrow column.

## debt/mortgage — walked (family): extra 300, lump 20,000, abc, more years, reload
### p4-mortgage-nochange-tile (sev 3, one, S) before typing, the biggest text on the page is a tile "no change / Extra $0 a month / type an extra amount above". shots/M6-mortgage.png
### p4-notsaved-no-save (sev 3, few, S) after a reload the what-if boxes read "Not saved yet.  Undo my typing" but the page has no Save (nothing can be saved). shots/M7-refi.png (left). core/place.js words.
### p4-mortgage-yearlist (sev 2, one, S) six "Year N" rows (600 px) sit on the first view of an answer page; the number box "1" repeats "Year 1".
### p4-mortgage-no-way-on (sev 3, few, S) Mortgage, Refinance, Consolidation, Credit score, Student loans have no "More on this" card (Payoff, Credit cards, What lenders see do). Mortgage never points to Refinance.
SCORE debt/mortgage 2: title-as-headline, a one-line card nobody asked for, a "no change" tile, no way on.

## debt/refinance — walked (family): Compare empty, Compare 5.5%/6000, folds, reload
Works: "Fill this in first." in red, focus in the box; "A close call" headline; the comparison is kept after reload.
### p4-refi-buried-cost (sev 4, one, S) the offer adds $86,476 of interest and 10 years 10 months, and that is only in the grey small print of the 4th tile ("interest over 30 years; the current loan has $190,195 left and ends 10 years 10 months sooner"); the green box says "Compared: $1,505 a month, $475 less than now." shots/M7-refi.png (right)
### p4-refi-echo (sev 1, one, S) green "Compared: $1,505 a month, $475 less than now." is repeated word for word in the sentence right under it.
SCORE debt/refinance 4: asks first, answers in words, keeps the offer; the long-run cost is too quiet.

## debt/ratios (What lenders see) — walked (renterDebt): both folds
### p4-ratios-verdicts-hidden (sev 3, one, M) the page's real content (four verdicts) is inside a fold titled "How this is worked out / 4 ratios": "Card limits in use 85% 🛑 hurts a lot", "Housing out of income 29% on the high side", and "Add a home payment like your $950 rent and a lender would see 50% of your income going to debts: more than most lenders accept". The headline only says 21%. shots/M8-ratios-score.png (left). Also the explanations are squeezed in a ~290 px middle column (11 lines of grey text).
SCORE debt/ratios 4: best headline of the debt pages; but the strongest warnings live in a fold with a formula's name.

## debt/credit-score — walked (renterDebt): Save empty, 900, 655, folds, tick a freeze, add newer score with FICO
Works: "Type the score, a whole number from 300 to 850." / "Use a number from 300 to 850." in red; "Saved. Riley's score: 655."; tick saves at once "Saved: Riley's credit is frozen at Equifax." and the shut row says "frozen at 1 of 3"; survives reload; "More on this" appears once a score exists.
### p4-score-notsure (sev 3, one, S) the default kind "Not sure" gives no meaning: "Riley's score: 655 / Seen November 26, 2026. Your app names the kind of score (FICO or VantageScore): pick it with your next score to see what it means." A layperson asks "is 655 good?" and gets homework. The kind cannot be set on the saved score.
### p4-score-no-edit (sev 3, one, S) a saved score has no Edit or Remove (controls on the page: "+ Add a newer score", "Save the alert day"); a typo stays. No list of earlier scores either.
### p4-score-checkbox-layout (sev 2, few, S) "Frozen at Equifax" is a label with a lone 20 px tick box on the line under it (three times). shots/M8-ratios-score.png (right). And the part never says where to freeze (no bureau names with a link or phone).
### p4-score-jargon (sev 2, one, S) "subprime / near prime / prime / superprime", "FICO Score 8 or VantageScore 3.0", "5 bands", "bureau".
SCORE debt/credit-score 3: a clean form and honest saves, but the default path ends with no verdict and no way to fix a typo.

## debt/consolidation — walked (renterDebt): Which debts, The offers, reload
### p4-consol-offers-guessed (sev 3, one, S) the fold "The offers / rates and fees" holds 8 boxes prefilled by the app (12%, 36 months, 5% fee, 4% fee, 18 months, 24%, 8.5%, 60 months); the shut row never says they are examples, and the tile above says "Saves $5,754".
### p4-zero-card-two-defaults (sev 3, few, S) the same move has two defaults: Credit cards says "15 months, 3% fee" ("0% transfer: saves about $931 over 15 months"), Consolidation says "0% for 18 months, then 24%; 4% fee" ("Saves $5,754").
### p4-consol-which-button (sev 1, one, S) "Which debts": ticking does nothing until the outlined "Use these" below; no hint.
SCORE debt/consolidation 2: no sentence, no action, a renter offered a home-equity line, example rates shown as "Saves", decimal years, a missing $.

## debt/student-loans — walked (studentLoanPlan from qa/fixtures/round8-households.mjs: a couple, $64,000 at 6.5%, $122,000 income)
### p4-student-cheapest-misleads (sev 4, one, M) the tile says "Repayment Assistance Plan / Cheapest way / $64,743 in today's money" and paints "$1,017 a month" green, beside "Standard, 10 years $727 a month". The "cheapest" plan costs $290 more every month; it wins by $419 of discounted money ($64,743 vs $65,162). shots/M9-student.png
### p4-student-jargon (sev 3, one, M) "adjusted gross income", "in today's money ... could earn 6.1% a year meanwhile", "Income-based (IBR)", "150% of the poverty line", "Repayment Assistance Plan (RAP)", "unpaid interest waived", "income-driven plans", "5.9 years", "empty: the Federal estimate's $122,000".
### p4-student-rules-wall (sev 2, one, S) "The rules as of 2026": four long bullets (about 110 words) open on the first view.
### p4-next-card-old (sev 2, few, S) the page ends with a card "Next" holding two outlined buttons "Pay off debt" and "Filing status" (siblings: card "More on this" with question rows). "Pay off debt" is not the page's name ("Pay off debts"); nothing says why "Filing status".
SCORE debt/student-loans 2: no sentence a person can repeat, a "cheapest" verdict that raises the monthly payment, and the densest jargon of the group.
