# Track e2, critic "person on a phone" (2026-11-30)

Worktree `uxb/ue/e2/wt` at bf508e4 (21 commits on 6a1ff21), against the read-only base `uxb/ue/base` (6a1ff21).
Both served from the kit, phone emulation, sandbox. Households: blank (nearly empty), freelancer, the renter with card
debt (Riley), the family (Ana and Bo), Ruth, Sam; each of the last four also with a bank file. 390 and 320 px, light
and dark, Largest text, amounts hidden. Build notes not read.

Evidence is under `uxb/ue/e2/crit-person/`: `logs/*.log` (every walk), `shots/*.png`, `out/*.txt` (the words of each
screen, old and new), `crops/*.png`. Nothing in the worktree was edited. No server of mine is left running.

## Verdict

Plainly better on nine of the ten pages. The answer now leads on every one, and nothing scrolls sideways in any of the
58 variant screens I took (320 px, dark, Largest, hidden) or the 90 at 390 px. Removals act at once with a named green line and an Undo.
But it is not ready as it stands: one flow got worse than before (Budget, picking suggestions one at a time), one new
form can silently save the wrong "how often" (Irregular expenses), and three hand-offs do not land where they promise
(Forecast to Bills, Subscriptions to Expenses twice).

## Item by item (before and after read side by side)

| # | Item | Verdict | Why, as a layperson |
|---|---|---|---|
| 1 | Bills headline | Plainly better | Family: old $5,426 without a file, $117 with one. New $4,768 and $4,885, the difference said in words ("3 more your bank shows, $117"). The list adds up to the headline ("12 bills come to $4,885"). See P5, P10. |
| 2 | Budget from the bank | One tap: plainly better. One by one: worse | "Use all 17 as my budget" is the first thing on the page, with a green line, an Undo and it survives reload. Tapping single suggestions is now harder than before (P1). |
| 3 | Paycheck | Plainly better | "About $1,275 lands in your account each payday", three whole-dollar rows, the stub "to the cent" one tap away. Old opened with three blue boxes of caveats and cents. See P6, P9, P14. |
| 4 | Where the money goes | With a bank file: plainly better. Without: the same | "You spent $2,577 in October, $449 more than September." Page went from 3,223 to 1,387 px. A household with typed spending and no file still gets no answer (P12). |
| 5 | Budget (50/30/20) | Better | Verdict is the headline. Moving a bill says what it changes ("here and on Expenses (your emergency fund target leaves it out)") and has an Undo that works. See P7. |
| 6 | Forecast | First view and chart: plainly better. Pay twice: only half | "You run short on Tuesday, December 1." "NoDec" overlap is gone. The double pay is announced, not removed, and the way to settle it does not land (P3). Alarm on nothing still holds: the freelancer gets "Not enough to go on yet", the blank plan the intro. |
| 7 | Income statement | Better | "In a typical month you keep $2,125." Signs replaced by words ("kept $2,454", "less than your plan says"). The page is still long, longer than before (2,549 to 2,697 px). |
| 8 | Budget first view, "over" | Plainly better | The start button is at y=290 (was 521). "$55 over" in place of "-$55 left". |
| 9 | One meaning of bills | Better | Renter: Bills $2,410 = the 50/30/20 "must-pay bills" $2,410. Family: $4,768 on both. |
| 10 | The small ones | Mostly better | Shorter bank fold, "Sharing costs" title, statuses on folds, subscriptions rows, the add form in place on Irregular expenses. See P2, P4, P11, P12. |
| 11 | Removals | Plainly better | Bills "Not regular", Subscriptions "Not a subscription", Sharing costs "Remove": no pop-up, the row goes, a green line names it, Undo puts it back (old Sharing costs asked through a browser confirm). |

## Findings

### e2-P1 (4) Budget: taking suggestions one at a time is worse than before
Steps: family with a bank file, Budget, tap "Use it" on the first suggestion, then keep the thumb where it is.
- New: the page jumps to the green line at the top; the next "Use it" is 1,308 px below the top of the screen
  (1.6 screens down), behind the new Envelopes card and "Spent this month with no envelope". Five taps a second apart
  on the same spot added 1 envelope; the second tap landed on the Groceries envelope and opened its edit form.
- Old: the list stayed under the thumb (next "Use it" at 434 px); the same five taps added 5 envelopes.
- Taps 400 ms apart: 1 envelope in both. `data-taps="repeat"` on "Use it" changes nothing, because the row is no
  longer under the thumb (the view's comment and the README say it is).
Evidence: `logs/w5-useit.log`, `logs/w4-quick.log`, `logs/w4-quick-pre1.log`, `logs/w4-quick-pre1-1100.log`,
`shots/quick-spot-new-n0-p0-g400.png`, `shots/budget-familyBank-new-5-one-used-full.png`.
Fix: after a single "Use it" keep the scroll where it is and say the green line inside the suggestions card (or as
the bottom echo), and keep the suggestions card directly under the hero until the person leaves the list.

### e2-P2 (4) Irregular expenses: a tap beside the "How often" chips silently switches to "Once a year"
Steps: Irregular expenses (empty), pick "One time", then tap the empty space right of the chip, or the words
"How often" (as one does to put the keyboard away). "Once a year" is now selected; nothing says so.
Cause: the chips sit inside the field's `<label>`, so a tap anywhere in it presses the first button. Each chip's
spoken name is also the whole label (a screen reader finds no button named "Once a year").
Result: $600 every three months can be saved as $600 once a year ($50 a month set aside in place of $200).
Evidence: `logs/w6e-sink-chip3.log`, `logs/w6d-sink-chip2.log`.
Fix: do not wrap the chips in a label (a `div.field` with the group's `aria-label`). The helper is
`selectChips` in `modules/cashflow/expenses/short-form.js` (batch uc); Income's "Whose" chips use it too: for the lead.

### e2-P3 (3) Forecast: the pay that may be counted twice is still counted, and "Check it on Bills" does not land
Steps: family or renter with a bank file, Forecast.
- The amber line says one paycheck may be counted twice, but the headline, "Lowest point" and "In 90 days" still
  count both (renter: "$22,025 in" over 90 days for someone who takes home $2,763 a month).
- "Check it on Bills" opens Bills at the top. "Payroll Deposit" is not on the screen: it is the fourth row inside the
  closed fold "Found in your bank files, 3 not on Expenses" (whose status speaks of bills, not pay). The instruction was 'mark the
  bank one "Not regular"'; no such button is visible on arrival.
- Family: the line names Ana's salary, but the deposit had already replaced Bo's salary in the list (Bo's $4,542 is
  missing until the deposit is hidden).
After "Not regular" and Back the forecast is right (each pay once). Evidence: `logs/w2-fc.log`,
`shots/w2-fc-familyBank-new-0-top.png`, `shots/w2-fc-familyBank-new-1-landed-bills.png`, `crops/fc-small-dark-top.png`.
Fix: settle it on Forecast itself ("They are the same pay" with an Undo), or open Bills with that fold open and the
row in view; say in the headline area that the figures include it.

### e2-P4 (3) Subscriptions: "Type a subscription" and "Change Streaming on Expenses" land on Expenses' summary
Steps: renter (no subscriptions), Subscriptions, tap the filled "Type a subscription". Expenses opens on "$2,710
going out each month" and three closed rows; there is no box to type in and nothing says Subscriptions.
"Change Streaming on Expenses" (family) also opens the top of Expenses, not Streaming's form, while the same row on
Bills opens that bill's own form with a way back.
Evidence: `logs/w10-sub.log`, `shots/w10-sub-renterDebt-new-1-landed.png`.
Fix: open the add form with the kind set to Subscriptions and a way back (`ctx.go("cashflow","expenses",[],{...})`
as Bills does with `edit` and `back`), or add in place as Irregular expenses now does.

### e2-P5 (3) Bills: the headline can count a bill twice, by the page's own words, and disagrees with Forecast
Family with a bank file: the headline $4,885 counts "Electric, water, gas $260" and "Tidewater Power $62"; the fold
says of Tidewater Power 'Maybe part of "Electric, water, gas" on Expenses' (and the same of the two subscriptions and
"Streaming"). Forecast, same household, lists Tidewater Power and drops Electric, water, gas.
Evidence: `logs/w1-bills.log`, `out/cashflow-forecast-familyBank-new.txt`, `out/cashflow-recurring-familyBank-new.txt`.
Fix: keep the "maybe part of" ones out of the headline until the person decides ("3 more your bank shows may already
be in these"), or pair them by the rule Forecast uses.

### e2-P12 (3) Where the money goes and Income statement: still nothing without a bank file
Family with $5,826 a month typed on Expenses and no file: both pages still show a title, a description and one
filled "Import a bank file". Item 10 asked for typing first and the bank file as the outlined second way; item 4 for
an answer sentence. Only the word "transactions" changed.
Evidence: `out/cashflow-spending-family-new.txt`, `out/cashflow-income-statement-family-new.txt`.
Fix: say what the plan knows ("Your plan says $5,826 a month goes out, the most to Mortgage payment") with a link to
Expenses, and make the bank file the outlined button.

### e2-P6 (2) Paycheck: the text names two folds that do not exist
The fold is "Set my own numbers". "The whole pay stub" says 'Type the figure from your pay stub under "Make it match
my pay stub"'; "How this is worked out" says 'set how often Riley is paid under "Riley: W-4 and deductions"'.
Evidence: `logs/w3-pay.log`, `shots/pay-family-new-1-stub-open.png`, `modules/cashflow/paycheck/view.js` line 108.

### e2-P7 (2) Budget (50/30/20): the move button reads as a label, and the verdict is said twice
- Under "Rent $950 a month" sits a button "Not a must-pay bill"; under "Eating out" a button "A must-pay bill". They
  read as statements about the row. "Count as a want" / "Count as a need" were clearer; the green line already says
  what changes.
- The headline is repeated in bold under the bars in other words ("Bills you have to pay take 87% ... more than the
  50% guideline"). Keep there only what is new ("Your largest: Rent $950, Car loan $350").
Evidence: `shots/w7b-bp-renterDebt-new-2-moved-full.png`, `shots/w7-bp-renterDebt-new-0-top.png`.

### e2-P8 (2) Budget: "Use these as my budget" has no Undo; its twin "Use all 17" has
Renter, no file: the tap adds 8 envelopes; the green line has no Undo (same as before this track) and repeats the
hero's sentence word for word. Evidence: `logs/w11-12.log`, `shots/w11-bud-renterDebt-new-1-used.png`.

### e2-P9 (2) Two new links are under 44 px
Budget, "Not sorted yet" row: "Sort it ›" is 52x19. Paycheck, two earners: "Check it ›" in the amber line is 68x19
(86x23 at Largest). Evidence: `sweep-1.log`, `logs/sweep-3.log`.

### e2-P10 (2) Bills first view: a 37 to 41 word sentence, and "due in 7 days" left the first view
The sentence under the headline grew from 27 words to 41 (no file) or 37 (with one); at 320 px with Largest text it
fills the first screen before any bill shows (`crops/var-1.png`). With a bank file the old page showed when each found
bill is due; now the six biggest are typed bills with no date and the found ones sit under "6 more bills".
Fix: move "Eating out and 3 more are spending you can change" down beside "12 bills come to $4,885"; say the next
due bill in one line under the headline.

### e2-P11 (2) Words
- 50/30/20: "$3,884 a month has no job yet" is budgeting slang. Better: "$3,884 a month is not spent or saved
  anywhere in your plan: it counts as saved here."
- Bills: "Not regular" on a power bill. Better: "Not a regular bill" (and "Not regular pay" on a deposit). Its green
  line says a power bill or a payroll deposit was taken "off Subscriptions".
- Where the money goes, part month: "the same as the same days of October". Better: "the same as October 1 to 23".
- Irregular expenses: card title "Add one". Better: "Add an irregular cost".
- Budget, blank plan: "Import a bank file first and the page will suggest amounts" beside the now outlined button.
  Better: "Or bring in a file from your bank and the page suggests amounts."
- Income statement: "Uncategorized" in "Where it went" while its own rows say "not sorted" and the sister pages
  "Not sorted yet"; "transactions" kept on every month row.
- Paycheck: "lands in your account" (one earner) and "lands in your bank" (two).
- Bills: "Eating out and fun and 1 more are spending you can change" trips on the two "and"s.
- Irregular expenses: the chosen chip is solid accent; the same control on Expenses is a light tint.

### e2-P13 (2) Two sibling headlines give the family two "take-home" figures
Paycheck: "About $10,798 lands in your bank each month" (its own two lines add to $10,799). Budget (50/30/20): "40%
of your take-home pay", which is $11,979 (in the fold). Neither first view says why they differ.
Evidence: `out/cashflow-paycheck-family-new.txt`, `out/cashflow-budget-percent-family-new.txt`.

### e2-P14 (2) Paycheck: "Set my own numbers" opens 16 boxes at once
The two a person is sent there for (how often paid, the tax on the stub) are first, followed by "W-4 Step 4(a)" to
"Other deductions after tax". Not new, but the redesign left it. Offer those two, then "More options".
Evidence: `logs/w3-pay.log` (census), `shots/pay-family-new-2-own-open.png`.

## The changed screens as a whole

- First view simple: yes on Paycheck, Spending, Forecast, Subscriptions, Sharing costs, Irregular expenses. Bills is
  wordy (P10); Income statement still shows every month and twelve kinds open.
- Where the eye lands: the answer, on every page with data.
- Next step and way back: "Next: ..." closes every page; Back from Expenses, Categorize and the Ledger returned to
  the same scroll with the same fold open.
- Saves confirm where the eye is: yes (Paycheck save echo, Irregular expenses add, Bills add and hide, Sharing costs).
  The exception is P1, where the confirmation pulls the page away from the work.
- Sideways scroll: none. Page errors: none. One filled button: held on every screen checked (selected chips aside).
- Reload: typing in the Irregular expenses form survived; Paycheck's saved fold stayed open. Forecast's chips go back
  to "90 days, All" after a reload.
- Not this track's, seen on the way: Forecast with "Savings" chosen puts every bill and the pay on that one account
  (`shots/w8-fc-renterDebt-new-2-savings.png`); Paycheck tells Ruth, who is retired, to add "Pay from a job".
