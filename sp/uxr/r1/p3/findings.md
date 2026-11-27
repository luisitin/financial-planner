# p3 findings: What you own and owe, and Property (commit d36c246), 390 px phone

Written as I go. Households: family (Ana and Bo), empty (new phone), retiredCouple.
Screenshots under shots/. Text dumps under out/walk1-<household>.json.

## Notes while walking (family, first pass)

- balance/net-worth (family): first view is four equal tiles, no sentence, no filled button on the first screen
  (the only filled button, "Save today's totals", is at y=1824 of 2124). 10 rows, each ~111 px tall, each with a red
  outlined "Delete" beside "Edit" (10 red buttons on one page). Amount sits on line 2 under the buttons, not on the
  title line. "as of 11/11/2026" repeated on all 10 rows. Owned and owed in one undivided list. No "More on this".
  shots/family-balance_net-worth-0.png, shots/c-fam-nw.png
- balance/accounts (family): "Balance over time: One balance so far..." directly above "Balances by day  0 saved /
  None saved yet. The balance on file comes from Net worth." (1 vs 0). Type names differ from Net worth's:
  "Roth IRA / 401(k)" vs "Roth (tax-free later)", "Brokerage (taxable)" vs "Investments outside retirement",
  "Real estate" vs "A home or land", "Personal / auto loan" vs "Car or personal loan". shots/c-fam-acc-assets.png
- balance/assets: title "Asset register" (jargon, AGENTS rule 14 names "assets" as the word not to use). Add form
  shows 11 boxes at once on an empty list (rule: five, rest in "More details (optional)").
- balance/statement vs balance/liquidity: "Cash covers 2.7 months of spending" vs "0.9 months covered ... 0.7 months
  of all spending" for the same household on the same day.

## Notes (empty plan = brand-new phone)
- property/purchase (empty): green line "Fits in the money left each month: $0 still spare." under "Finance it now
  $156 a month", with the tile "$0 Left over each month". And "There is not this much usable cash: the rest is set
  aside for goals or is your emergency fund." for a person with no accounts at all. shots/c-empty-purch-home.png
- property/renovation (empty, no home on file): still answers "$28,500 Adds to the home's value", "Personal loan /
  Cheapest way to pay", "Usable cash is $0: not enough to pay cash."
- property/home (empty): "Add the home on Net worth as Real estate" but Net worth's Type list calls it
  "A home or land" (no "Real estate" in the list). Same words on renovation: "(as Real estate)".
- balance/projection (empty): buttons are bare page names "People" (filled) and "Retirement"; one 37-word sentence
  lists three things the plan needs; nothing says which are done.
- balance/statement (empty): filled button "Accounts" (no page is called Accounts; it is Net worth).
- balance/update (empty): "Set up my plan" filled button and the shell's "Set up my plan ›" row both on screen.
- Net worth add form: Current balance box shows gray "8,200" with "Our guess: a typical bank balance."

## FINDINGS (formal)

### p3-nw-edit-jump  sev 4, one, M  balance/net-worth
Tapping "Edit" on a row opens the form at the END of the list, not at the row. Family (10 accounts): tap Edit on
"House" (row 1, y=526) -> page scrolls by 1,195 px, the form "Edit House" appears at y=1668 glued under the last
row ("Visa card") with no card edge; focus stays on the off-screen Edit button (kit: focus "button Edit (off
screen)"). shots/nw-edit-0.png. Fix: open the form in place, as the row itself (the row becomes the form: an `item`
part per docs/OPTIONAL.md, or replace the <li> with the form), heading "House", first box focused; Save/Cancel put
the row back. modules/balance/net-worth/view.js (the `editing` branch that appends the form after the list).

### p3-nw-delete-no-undo  sev 4, few, M  balance/net-worth (+ accounts, assets, liabilities, rental)
Delete on Net worth is a browser dialog "Delete Visa card?" (OK / Cancel) and then "Visa card removed." with no
Undo; the dialog does not say what goes with it (its saved balances, its rate and payment on Debts, goals paid from
it). The red "Delete" sits 8 px right of "Edit" on all 10 rows. The app has ui.undoable (core/ui/undo.js) and other
pages use it. Fix: no dialog; remove at once and say "Visa card removed. Undo" (the bottom note carries Undo, as on
Update my balances); same for "Remove" of a saved total, a belonging, a rental and "Clear these details" on Debts.
modules/balance/net-worth/view.js:619 `del`, :916; accounts/view.js:103; assets/view.js:109; liabilities/view.js:207;
rental/view.js:312.

### p3-nw-first-view  sev 4, one, M  balance/net-worth  (redesign 1, see end)
First screen = four equal tiles and the first three rows; no sentence, no filled button (the only filled button on
the page, "Save today's totals", is at y=1824 of 2124). Tile 4's sub-line runs five lines ("$128,000 in retirement
accounts, taxed when taken out; $31,000 tax-free; $18,000 in other investments") so the tiles are ragged and "You
owe" has 70 px of empty space. Each row is 111 px tall (10 rows = 1,110 px) because Edit + Delete take a line of
their own and the amount sits on line 2 under the buttons; "as of 11/11/2026" is printed on all 10 rows; things
owned and owed run together in one list (Update my balances splits them under "WHAT YOU OWN" / "WHAT YOU OWE").
No "More on this" at the foot (Debts, Emergency fund, the years ahead, the one-page statement are siblings).

### p3-purchase-empty-wrong  sev 4, few, S  property/purchase, property/renovation
On a phone with nothing typed, the example answers with the plan's zeros as if they were facts. Purchase: tile
"$0 Left over each month", then in GREEN under "Finance it now $156 a month": "Fits in the money left each month:
$0 still spare." ($156 does not fit in $0), and under "Pay cash now": "There is not this much usable cash: the
rest is set aside for goals or is your emergency fund." (there are no goals and no accounts). Renovation: "Usable
cash is $0: not enough to pay cash." shots/c-empty-purch-home.png. Fix: when the plan has no income/spending or
no accounts, drop the fit lines and the "Left over each month" tile and say once, gray: "Add your income and
accounts to see whether it fits. [Set up my plan]". Never colour a fit line green unless leftover >= payment and
leftover is known. modules/property/purchase/view.js + compute.js (fit / cash lines), renovation/view.js.

### p3-realestate-word  sev 3, few, S  property/home, property/renovation, balance/accounts, balance/update, balance/statement
The empty Home page says "Add the home on Net worth as Real estate"; Renovation says "(as Real estate)". Net worth's
Type list has no "Real estate": it is "A home or land". Account detail's picker and Update my balances use a second
set of type names: "Real estate", "Roth IRA / 401(k)" (under "Bo's Roth IRA"), "Brokerage (taxable)",
"Personal / auto loan", against Net worth's "A home or land", "Roth (tax-free later)", "Investments outside
retirement", "Car or personal loan". Fix: one list of type names (Net worth's plain ones) exported from one place
(core/accounts.js or wherever TYPE labels live) and used by accounts/view.js, update/view.js, home/view.js and
renovation/view.js; the sentence becomes "Add your home on Net worth (type: A home or land)".

### p3-assets-kind-default  sev 4, one, S  balance/assets
Add a belonging: "Kind" starts on its first option, "Electronics and computers". I added "Sofa", paid $1,800 on
5/1/2022, touched nothing else: the list says "Sofa $154 / Electronics and computers ... Worth about $154 now:
loses about $360 a year over 5 years" and the tile "$154 Your belongings". A wrong worth, stated plainly, from a
default nobody chose. shots/c-acc-assets-tasks.png. Fix: Kind starts on "Choose one" (required), or guess it from
the name (sofa, couch, table -> Furniture); "Something else" keeps its value until a kind is picked.

### p3-assets-form-long  sev 3, one, M  balance/assets
The add form shows 11 boxes at once on the empty list (What it is, Kind, Where it is, Day you bought it, What you
paid, Years it lasts, What it is worth now, Insurance that covers it, Listed by name, Make/model/serial, Where the
receipt is): 1,100 px of form, "Add it" at y=1810. Rule R21: five boxes, the rest under "More details (optional)".
Fix: first view = What it is, Kind, What you paid, Day you bought it; the other seven under "More details
(optional)". Also each new belonging adds two lines to "Worth a look" ("Sofa is not tied to a policy...", "Sofa
has no note of where the receipt or photos are...") above the list itself: cap at 3 and group ("3 belongings have
no policy picked").

### p3-guess-line-under-own-value  sev 3, app, S  balance/liabilities (form kit: every form with a guess)
Debts > Visa card: the box holds the person's own 23.9 and the line under it still reads "Our guess: the average
rate on cards that charge interest. On the statement; type 22.9 for 22.9%." Same under "Payment a month $190".
A person reads their own figure as the app's guess. shots/liab-edit.png. Fix in core/ui/dom.js helpWith():
when the box has a value, the line is the plain help only ("On the statement; type 22.9 for 22.9%."); the
"Our guess: ..." sentence shows only while the box is empty (swap on input).

### p3-months-disagree  sev 4, few, M  balance/liquidity, balance/statement, balance/net-worth
Same household, same day, three answers to "how much cash, how many months":
 - Emergency fund hero: "0.9 months covered", tile "0.7 months of all spending", "Usable today $4,200".
 - Balance sheet: "Cash covers 2.7 months of spending ($5,826 a month)", "Cash you can use today: $15,700".
 - Net worth tile: "$33,700 is cash or easy to sell".
And on Emergency fund itself the list headed "Usable today / cash, checking, savings" shows Ally savings $11,500 +
Chase checking $4,200 = $15,700 while the tile above it says "Usable today $4,200". The page knows why (the blue
box: 'The money in Ally savings is kept for your "Emergency fund" goal, so it is not counted'), but the headline is
red, "thin", and the goal is literally called Emergency fund. shots/c-fam-liab-liq.png, shots/c-liq.png.
Fix: (1) a goal whose name or kind is an emergency fund counts by default (the page then opens "3.3 months
covered" and says "counts Ally savings, your Emergency fund goal. Not for emergencies? Stop counting it");
(2) in the list, move a set-aside account under its own line "Set aside for goals: Ally savings $11,500 (not
counted)"; (3) the Balance sheet's cushion line uses the same figure and words as Emergency fund and links to it.
modules/balance/liquidity/compute.js + view.js, modules/balance/statement/compute.js.

### p3-liq-first-view  sev 3, one, M  balance/liquidity
330 words (answer budget 160). The target is said three times in the hero ("target: 6 months ($28,610)", "the plan
aims for 6", "The target is 6 months of the bills you have to pay."); tiles 2 and 3 repeat the hero again ("0.9
Months of bills covered", "$28,610 Emergency fund target"); the filled button ("Save the new balance") is at y=903,
under the fold, inside a 60-word "Your next move" paragraph with four figures. "Change how many months ›" leaves the
page for Assumptions (which greets with an unrelated amber notice "You have not looked the other numbers over
yet"). After counting the goal the pill says "enough for now" in amber over an amber bar. Fix: hero = headline,
bar, ONE sentence, then chips "3 months · 6 months · 12 months · Type my own" (choice() from core/ui/more.js) in
place; tiles cut to the two that are new (Usable today, Investments you could sell); the three account lists
become one part "Where the money is" (3 groups); "enough for now" pill uses the neutral pill, not amber.

### p3-proj-precision  sev 3, few, S  balance/projection, property/home, property/rent-vs-buy
Figures 10 to 34 years out are printed to the dollar: "$867,978 In ten years (2036)", "$1,635,727 At retirement
(2055)", "2045 · age 55 $1,272,845 / $855,026 saved and invested · $417,819 home", "In money of the day, 2060's
$1,574,043 is $4,300,136"; Home "In 10 years (2036) $370,666 worth about $536,028, $165,361 still owed"; Rent or
buy "$104,290 ... buyer $187,220, renter $291,520". A guess 30 years out that ends in ",727" reads as a promise.
Fix: one helper in core/format.js, e.g. money.about(n): 3 significant figures above $100,000 ("about $868,000",
"about $1.64 million"), nearest $100 below; use it for any figure dated after this year.

### p3-proj-first-view  sev 3, one, M  balance/projection
No sentence and no action: three tiles, a chart, then 12 rows. "today's money" appears 12 times (every "Along the
way" row ends "net worth $585,090 in today's money"). Chart: axis text is 11 px; ticks are 0 / 418k / 835k / 1.3M
/ 1.7M (not round); the label "retire" sits on the line at the top right; "2054" and "2060" nearly touch.
The foot card is still titled "Next" with two bare buttons "Net worth today" and "Retirement" (design log
2026-11-06: rename to "More on this", rows as questions). The fold is a page-own "Assumptions" card (the app also
has a page called Assumptions) saying "Investment returns, inflation and pay growth are the plan's own, on
Settings". Retired couple: tiles "Net worth now $1,063,000" and "At retirement (2026) $1,092,503" show two figures
for the same year. Fix: headline sentence "On this path you are worth about $870,000 in ten years and about
$1.6 million when you retire in 2055 (in today's money)."; say "in today's money" once under the chart; round
ticks (0, 500k, 1M, 1.5M, 2M), 12 px labels, markers labelled under the axis; fold renamed "Set my own numbers"
via part(kind "own"); foot = links(): "What am I worth today?" / "Will the money last in retirement?"; hide the
"At retirement" tile when retirement is this year or past.

### p3-home-year-cost-silent  sev 4, one, S  property/home
"A year of owning it" adds up to "A year $20,153 / $1,679 a month" from only "Upkeep and repairs $3,800" and
"Mortgage interest $16,353" when property tax and home insurance were never typed, and says nothing about them.
I typed $6,800 tax and $2,400 insurance into "The home's details": the same card became "A year $29,353 / $2,446 a
month" (+46%). The first figure was presented as the cost of owning the home. shots/c-fam-stmt-home.png. Fix:
while either box is empty show its row with a gray guess and the mark "(our guess)" (the app already guesses both
on Rent or buy: "Property tax, insurance, upkeep $870"), or a line under the total: "Not counted yet: property
tax, home insurance. Add them" (link opens the details part at that box, ?show=propertyTax). After the save the
green line should name the new answer (R7): "Saved. A year of owning it is now $29,353." not "Saved."
modules/property/home/compute.js (yearly), view.js.

### p3-home-ahead-unlabelled  sev 3, one, S  property/home
"Ahead" rows read "In 5 years (2031)   $228,438 / worth about $451,321, $222,883 still owed": the bold figure has
no label (it is the part that is yours). Fix: "In 5 years (2031) · yours: about $228,000 / worth about $451,000,
$223,000 still owed". Also "The home's details" opens with 10 boxes at once; keep What you paid, Year you bought
it, Property tax a year, Home insurance a year in sight and put the other six under "More details (optional)".

### p3-todays-dollars-two-meanings  sev 3, few, S  balance/projection, property/renovation, property/home, property/rent-vs-buy
Four siblings, four money bases, two near-identical names: Projection "in today's money" (prices taken out);
Renovation "in today's dollars" = something else ('"In today's dollars" allows for the 6.1% a year money could
earn meanwhile'); Home "Not in today's dollars."; Rent or buy "Dollars of each year, not adjusted for inflation."
Fix: keep "in today's money" for the price-adjusted meaning only; Renovation says "$2,637 more than paying cash,
counting what your cash would have earned"; Home and Rent or buy say "in the dollars of that year".
