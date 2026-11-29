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
