# ud/d1 critic: the person on a phone

Worktree `uxb/ud2/d1/wt` (five commits on 521adb8) against the old app `uxb/ud2/base`. Both were served side by side
(ports 9744 new, 9745 old, stopped) and used as a phone in the sandbox with the kit. Screenshots, scripts and raw
output are in `uxb/ud2/d1/crit-person/` (`shots/` holds the PNGs named below). No tracked file of the worktree was touched.

Households used: a new phone (nothing typed), Sam stopped mid-setup, the family of Ana and Bo, Pat and Lee, the
renter with four debts, Ruth (retired), the family with invented bank lines (12 waiting to be sorted) and the family
with the path finished. Widths 390 and 320, light and dark, the Largest text and amounts hidden.

## Verdict

The idea is right and, at the owner's width with the usual text, the foot of a page is plainly better than it was:
it says where the next tap goes and stays in the topic. It is not ready to land. The row that carries the new words
never wraps, so the longer words run off the screen: at 390 px with the Largest text 39 of 158 pages have the row cut
off and 29 are wider than the screen, which also cuts off the "Saved" note of every save on those pages. The old app
had none of this for the same household. That one fault is the blocker; the rest are words and loose ends.

## Item by item, old against new

| # | Item | Old | New | Judgement |
|---|---|---|---|---|
| 1 | The chain | "Continue your plan: step 2 of 8 ›" on every page | "Next in Investments: Allocation ›", in the menu's order, on every page but the last of a topic | Plainly better at 390 px, usual text. Worse wherever the row is cut off (d1-P1). The names it shows are often jargon (d1-P5). |
| 2 | End of a topic | "Continue your plan: step 2 of 8 ›" | family: "Back to your plan: Your month ›"; finished plan: "Back to your plan ›" | Better for a household past the first step. The same as before for one still on the first step: "Continue your plan: Set your first goal ›" (d1-P6). |
| 2 | Import | "Continue your plan: step 2 of 8 ›" | "Next: sort the 12 waiting ›" | Plainly better. Small words point (d1-P12). |
| 3 | Empty plan | "Set up my plan ›" | The same on 55 of the 57 pages looked at; Settings and Help now lead on inside System | Not plainly better on those two (d1-P9). No doubled "Set up my plan" anywhere. |
| 5 | A moved guess | "Saved Credit card. The payment is our guess for now: type the real one when you have it." | adds "Our guess for credit card payment went from $70 a month to $40 a month." | Better: the promise is kept. Wordy (d1-P7), and at 320 px Largest the note that carries it is cut off (d1-P1). |
| 6 | Debts under Debt | Under Own and owe only | First under Debt on All pages and in Help | Better. The All pages row looks unfinished (d1-P8). |
| 7a | Step name | "The yearly amount the law requires": 2 lines at 390 px | "Required withdrawals": 1 line at 390 px | Better at 390. Still 2 lines at 320 px Largest, as before (d1-P11). |
| 7b | Two "Emergency fund" | Two rows that read the same | "Emergency fund · how long it lasts", "Emergency fund · your goal" | Plainly better. |
| 7c | Typing that came back | "Not saved yet. Undo my typing" on a page with no Save | "Still here from last time. Clear it" | Plainly better. A form that saves still says "Not saved yet". |
| L1 | Debt step | Sends to Net worth | Not built | d1-P2 |
| L2 | "Next best action" | In the health score's words | Not built | d1-P3 |

## What every changed screen was checked for

- **One way on.** 57 pages for four households at 390 px: one quiet row each. No row links to its own page (Expenses
  as the plan's next step keeps "This is step 2 of 8 of your plan ›", which draws it as a step). No page has two
  way-on rows (a "‹ Back to ..." line can sit above the row on a page opened from another, as before). Six have none because the page's own filled button goes to the same place (Ledger with no lines:
  "Import a bank file"; Goal prioritizer for Pat and Lee; four Overview pages on a new phone, as before).
- **A step keeps its Next.** Ruth's last step reads "Step 6 of 6 · Required withdrawals" with the filled
  "Still to do: The questions ›" (`shots/i67-new-390l-rmd-step-foot.png`).
- **The chain matches the menu.** All 158 pages: the row leads to the menu's next page in every topic, except the
  resting pages of Overview and Debts (d1-P4).
- **Back and reload.** Holdings to Allocation to Rebalance by the row, Back returns to Allocation with the row in
  view, Forward and reload keep the page; Settings to Assumptions, Back returns to Settings at the same scroll (1362).
- **Taps.** The row's link is 44 px high at every size.
- **Sideways.** Fails: d1-P1.
- **Saves confirm themselves.** At 390 px the Debts green line is in view. At 320 px Largest it is cut off: d1-P1.
- **Tests.** `tests/ud-d1-way-on.test.mjs` and `modules/overview/guide/module.test.mjs`: 72 pass, 0 fail. I ran no
  other check.

## Page to row (390 px, light)

| page | new phone | Sam, mid-setup | family (Ana and Bo) | Pat and Lee | old app, family |
|---|---|---|---|---|---|
| investments/holdings | Set up my plan › | Next in Investments: Allocation › | Next in Investments: Allocation › | Next in Investments: Allocation › | Continue your plan: step 2 of 8 › |
| investments/fees | Set up my plan › | Next in Investments: Performance › | Next in Investments: Performance › | Next in Investments: Performance › | Continue your plan: step 2 of 8 › |
| investments/crypto | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| retirement/contributions | Set up my plan › | Next in Retirement: Social Security › | Next in Retirement: Social Security › | Next in Retirement: Social Security › | Continue your plan: step 2 of 8 › |
| retirement/annuities | Set up my plan › | Next in Retirement: How much to take out › | Next in Retirement: How much to take out › | Next in Retirement: How much to take out › | Continue your plan: step 2 of 8 › |
| retirement/rmd | Set up my plan › | Next in Retirement: Roth conversions › | Next in Retirement: Roth conversions › | Next in Retirement: Roth conversions › | Continue your plan: step 2 of 8 › |
| retirement/early-access | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| taxes/federal | Set up my plan › | Next in Taxes: Bracket explorer › | Next in Taxes: Bracket explorer › | Next in Taxes: Bracket explorer › | Continue your plan: step 2 of 8 › |
| taxes/hsa-fsa | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| reports/plan-summary | Set up my plan › | Next in Reports: Financial statements › | Next in Reports: Financial statements › | Next in Reports: Financial statements › | Continue your plan: step 2 of 8 › |
| reports/if-something-happens | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| transactions/ledger | Set up my plan › | (no row; the filled button "Import a bank file" is the way on) | (no row; the filled button "Import a bank file" is the way on) | (no row; the filled button "Import a bank file" is the way on) | Continue your plan: step 2 of 8 › |
| transactions/import | Set up my plan › | Next in Transactions: Categorize › | Next in Transactions: Categorize › | Next in Transactions: Categorize › | Continue your plan: step 2 of 8 › |
| transactions/duplicates | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| ai/glossary | Set up my plan › | Next in Helpers: Voice notes › | Next in Helpers: Voice notes › | Next in Helpers: Voice notes › | Continue your plan: step 2 of 8 › |
| ai/notes | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| system/settings | Next in System: Assumptions › | Next in System: Assumptions › | Next in System: Assumptions › | Next in System: Assumptions › | Continue your plan: step 2 of 8 › |
| system/assumptions | Set up my plan › | Next in System: Help › | Next in System: Help › | Next in System: Help › | Continue your plan: step 2 of 8 › |
| system/help | Next in System: How we work out the answers › | Next in System: How we work out the answers › | Next in System: How we work out the answers › | Next in System: How we work out the answers › | Continue your plan: step 2 of 8 › |
| system/methods | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | Continue your plan: Set your first goal › | Continue your plan: step 2 of 8 › |
| balance/liabilities | Set up my plan › | Next in Own and owe: Net worth projection › | Next in Own and owe: Net worth projection › | Next in Own and owe: Net worth projection › | Continue your plan: step 2 of 8 › |
| debt/payoff | Set up my plan › | Next in Debt: Mortgage › | Next in Debt: Mortgage › | Next in Debt: Mortgage › | Continue your plan: step 2 of 8 › |
| cashflow/income | Set up my plan › | Next in Cash flow and budget: Expenses › | Next in Cash flow and budget: Expenses › | Next in Cash flow and budget: Expenses › | Continue your plan: step 2 of 8 › |
| cashflow/expenses | Set up my plan › | You are on the next step of your plan: enter what goes out. | This is step 2 of 8 of your plan › | Next in Cash flow and budget: Income statement › | This is step 2 of 8 of your plan › |
| goals/prioritizer | Set up my plan › | Continue your plan: Enter what goes out › | Back to your plan: Your month › | (no row; the filled button "Add your goals" is the way on) | Continue your plan: step 2 of 8 › |
| overview/pages | Set up my plan › | Next in Overview: Our guesses for you › | Next in Overview: Our guesses for you › | Next in Overview: Our guesses for you › | Continue your plan: step 2 of 8 › |
| estate/documents | Set up my plan › | Next in Estate and legacy: Choices to take to a lawyer › | Next in Estate and legacy: Choices to take to a lawyer › | Next in Estate and legacy: Choices to take to a lawyer › | Continue your plan: step 2 of 8 › |

With invented bank lines: Import "Next: sort the 12 waiting ›", Ledger "Next in Transactions: Import ›", Categorize
"Next in Transactions: Rules ›". With the path finished: Crypto and "How we work out the answers" read
"Back to your plan ›" (old: "See your plan ›"); Holdings still "Next in Investments: Allocation ›".

## Findings

### d1-P1 (5) The way-on row never wraps: it is cut off, widens the page, and cuts off the "Saved" note
Steps: family, any page with a long next name, scroll to the foot. Then tick a paper on Estate documents, or change a
card's rate on Debts.
Evidence, family, all 158 pages (`crit-person/rowfit-*.txt`, `rowfit-*.json`):

| Screen | Rows cut off past the row's border | Pages wider than the screen | Worst |
|---|---|---|---|
| 390 px, usual text | 2 | at least 1 | "Next in Cash flow and budget: Bills and regular payments ›" 30 px over; page 394 px |
| 320 px, usual text | 29 | 21 | page 394 px on a 320 px screen |
| 390 px, Largest | 39 | 29 | page 507 px on a 390 px screen |
| 320 px, Largest | 89 | 83 | page 507 px on a 320 px screen |
| old app, 320 px, Largest | 0 | 2 (other causes: Plan summary 344, All pages 334) | |

- `shots/fit-new-family-390l-usual-cashflow_budget-percent.png`: at the owner's width and usual text the row runs
  over its border and the "›" is at the screen's edge.
- `shots/new-family-390d-largest-system_help-foot.png`: "Next in System: How we work out the answe".
- `shots/fit-new-family-320l-largest-estate_documents.png`: "Next in Estate and legacy: Choices t".
- Estate documents, 390 px Largest, tick "Will: Ana": the bottom note is laid out from 16 to 461 px on a 390 px
  screen and reads "Will: Ana marked signed. Tap its nan" (`shots/echo-new-estate_documents-390-largest.png`); old
  app 16 to 374, whole.
- Debts, 320 px Largest, change a card's rate: the note is 16 to 374 px on a 320 px screen and every line is cut,
  the new sentence too: "went from $70 a month to $4" (`shots/debts-new-renterDebt-320-largest-4-saved.png` against
  `shots/debts-base-renterDebt-320-largest-4-saved.png`). The page is 390 px wide because the row's link
  "Next in Own and owe: Net worth projection ›" ends at 390.
Cause: `modules/overview/guide/frame.js` line 99, `.gb-compact a { flex: none; ... }`. The link cannot shrink or wrap.
This was always so: the old "Continue your plan: Set your first goal ›" was 55 px over for Pat and Lee at 320 px
Largest. The new words are longer on most pages, so it now shows at the owner's width.
Not shown: that a finger can drag the page sideways. A synthesized drag left it in place; the measured facts are the
cut-off words and the wider layout.

### d1-P2 (3) L1 is not built: the debt guide's first step still sends people to Net worth
Steps: Sam mid-setup, open `#/balance/net-worth?guide=debt&step=add`.
Evidence: the bar reads "Add every card, loan and mortgage with what you owe today (if accounts are listed already,
tap + Add another account first), choose its kind under Type, like Credit card or Mortgage, then tap Add account."
(`shots/L1-new-samMidSetup-debt-add-top.png`; `journeys.js` line 231, `page: "balance/net-worth"`). Debts has its own
short form with "Add it" and "+ Add another debt".

### d1-P3 (2) L2 is not built: the health score still names "Next best action"
Steps: family, Plan health score.
Evidence: "Japan trip: saving for it starts in December 2026, when its turn comes on Next best action."
(`shots/L2-new-family-health-score.png`; `health-score/compute.js` line 194). The page is called
"What to do with spare money".

### d1-P4 (2) Debts is first under Debt, yet its way on leaves Debt
Steps: family, menu, Debt, Debts, scroll to the foot.
Evidence: "Next in Own and owe: Net worth projection ›" (`shots/new-family-390l-balance_liabilities-full.png`). The
menu, All pages and Help now all list Debts first under Debt, where the next page is Pay off debts. Apart from the
resting pages of Overview and the plan's own step, it is the only page of the 158 whose row does not follow the list
it is shown in (`crit-person/menu.txt`, `menu.json`).

### d1-P5 (2) The row puts jargon titles at the one way on
Evidence, read on screen: "Next in Investments: Asset location ›", "Next in Taxes: Bracket explorer ›",
"Next in Own and owe: Asset register ›", "Next in Insurance and risk: Cash-value model ›",
"Next in Retirement: Roth conversions ›", "Next in Career and income: Human capital ›", and
"Medicare and IRMAA" (rule 14 says spell IRMAA out). The brief's own example was "How your money is split"; the page
is titled "Allocation". Sam, a renter of 24, is walked from Retirement contributions through Pensions, Annuities,
Required withdrawals and Medicare (the chain is the same for every household: `crit-person/sweep-new.json`).

### d1-P6 (2) The end of a topic still says "Continue your plan: Set your first goal ›" for most households
Steps: Pat and Lee or Sam, Crypto (last of Investments) or any last page of a topic.
Evidence: Pat and Lee "Continue your plan: Set your first goal ›", Sam mid-setup
"Continue your plan: Enter what goes out ›", Sam after setup "Continue your plan: Set your first goal ›" (Consolidation),
the family "Back to your plan: Your month ›". Six of the kit's nine finished households stand on the first step (read
with `pathSummary`; seen on screen for the three named), so they get the old words: it is the row the audits quoted.
Two wordings for one row, chosen by a state the person cannot see.

### d1-P7 (2) The moved-guess line is three sentences and does not name the card
Steps: family, Debts, + Add another debt, Credit card, owe 2000, rate 29.9, Add it; Edit, rate 9.9, Save.
Evidence: "Saved Credit card. The payment is our guess for now: type the real one when you have it. Our guess for
credit card payment went from $70 a month to $40 a month." Five green lines at 390 px
(`shots/debts-new-family-390-4-saved.png`). "Our guess" twice, "a month" twice, and "credit card payment" is the
kind of guess, not the card (two cards with guessed payments would read alike). With amounts hidden it reads
"went from $••• a month to $••• a month."

### d1-P8 (2) On All pages the new Debts row is a bare name among rows that each say what the page is for
Steps: family, All pages, scroll to Debt.
Evidence: `shots/i67-new-390l-pages-debt.png`: "Debts" alone (52 px), then "Pay off debts" with its line, and so on.
Help shows Debts with its line and now says "Debt 9 pages", so Help's counts add up to 159 while All pages says
"158 pages, by topic."

### d1-P9 (2) On a new phone Settings and Help no longer offer the one start
Steps: new phone, Settings, scroll to the foot; then Assumptions; then Help.
Evidence: Settings "Next in System: Assumptions ›" (old: "Set up my plan ›"), Assumptions "Set up my plan ›", Help
"Next in System: How we work out the answers ›" (`shots/new-new-390l-system_settings-foot.png`). Someone who opened
Settings to make the text larger is sent to a page of rates. Assumptions stops the chain because Help is judged
unable to show anything on an empty plan, though Help shows its page list and its questions on a new phone
(`shots/new-new-390l-system_help-foot.png`); Document reader's row is likewise "Set up my plan ›", not Glossary.
This follows the brief, so it is the lead's call.

### d1-P10 (1) Tapping the row quickly through a topic loses taps
Steps: family, Allocation, tap the row about every half second.
Evidence: `crit-person/flip.mjs`: at 0.55 s between taps 3 went and 3 were lost at Performance, where the row sits
within 40 px of the last tap; at 0.85 s all 6 went. It is the tap guard doing its job (`core/taps.js`), and the old
row never sat under the same thumb twice.

### d1-P11 (1) "Required withdrawals" is still two lines in the top bar at 320 px Largest
Evidence: `shots/i67-new-320l-largest-rmd-step-top.png` against `shots/i67-base-320l-largest-rmd-step-top.png`: two
lines each, in the sandbox with its pill. One line at 390 px (was two). The design note's "one line at 320 px
Largest" did not hold here. The step page now says the two words four times: top bar, step line, heading, foot.

### d1-P12 (1) "Next: sort the 12 waiting ›" does not say twelve of what
Evidence: `shots/new-familyBank-390l-transactions_import-foot.png`. With nothing waiting the row is
"Next in Transactions: Categorize ›".

### d1-P13 (1) All pages, a directory, ends "Next in Overview: Our guesses for you ›"
Evidence: the table above. The old row led to the plan.

## Not verified

- A page turned off in Settings being skipped by the chain: covered by the build's tests, not walked.
- A form that writes to the plan under a button whose first word is not a saving word ("Use this amount",
  "Move money", "Watch it", "Merge") would now read "Still here from last time. Clear it" after a reload. That is
  from reading `core/shell-words.js` `SAVES` and the forms' labels; I could not get typing into one of those forms
  to come back after a reload, so it is not a finding.
- `npm run check`, the leak guard and the first-view tests: not run by me.
