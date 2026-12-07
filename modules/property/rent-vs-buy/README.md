# Rent vs buy  (`property/rent-vs-buy`)

**Status:** usable (phase 10)
**Purpose:** Renting against buying the same home, as two households that start with the same money: who comes out ahead after the years you stay, the year buying pulls ahead, and the rent at which the two are even.

## Inputs
`whatIfs.rentVsBuy` (the figures; defaults below), the plan's own return (`insurance/term-vs-permanent` `planReturn` less `TAX_DRAG`). Writes `whatIfs.rentVsBuy = { price, downShare, rate, termYears, taxRate, insuranceRate, maintenanceRate, hoaMonthly, buyCosts, sellCosts, appreciation, rentMonthly, rentGrowth, rentersInsurance, investReturn, years, itemize, marginalRate }`. A what-if: nothing in the plan changes.

## Outputs
`compute(plan, { previews? })` -> `{ inputs, monthlyPI, loan, upfront, firstYear: { buyMonthly, rentMonthly }, rows[], atEnd: { year, buyerWealth, renterWealth, ahead, winner }, breakevenYear, rentEven, previewed? }`
(`previews` and `previewed`: "Our guesses in the boxes" below). `inputsOf(plan, previews?)`. Also exported: `estimators`
(re-exported by `module.js`), `PREVIEWED`, `PREVIEW_KEYS`, `typicalRent`, `rentOnFile`.

## Formulas (the "two households" method)
- Loan = price x (1 - down); payment = pmt(rate / 12, term x 12, loan); interest and principal month by month.
- Buyer's yearly cost = interest + principal + property tax + insurance + upkeep (each a share of the home's value that year) + HOA (rising with rent growth) - tax saved (when itemizing: (interest + property tax up to $40,000) x the top rate).
- Renter's yearly cost = rent (rising each year) + renters insurance.
- The renter starts with the deposit and closing costs invested. Each year both pots grow at the investment return, and whoever paid less adds the difference to their own pot.
- Buyer's money if sold = value x (1 - selling costs) - the loan left + the buyer's pot; renter's money = the renter's pot. Ahead = buyer - renter.
- Breakeven year = the first year (up to 40) the buyer is ahead. Rent at which they are even = bisection on the starting rent for the chosen years.
- Defaults: $400,000, 20% down, 6.5% for 30 years, property tax 1.1%, insurance 0.35%, upkeep 1%, closing 3%, selling 6%, home growth 3%, rent $2,200 rising 3%, renters insurance $180, 10 years, no itemizing (22%).

## Our guesses in the boxes (smart guesses C9, 2026-11-14; spec 12.1 "K3 previews")
An empty **Home price**, **Rent for a similar home**, **Mortgage rate**, **Property tax** or **Home insurance** box shows our
guess in gray with one line under it ("Our guess: typical rent before utilities in Ohio."). The answer counts it while the
box stays empty, on this page only; an empty box saves `null`, never the figure, and no `plan.guesses` entry is made; opening
the page writes nothing. While nothing is saved the card at the top says the answer is an example, first ("In this example,
renting comes out ahead by about ..." over "A typical Ohio home of $250,000 with 20% down, against renting a similar one for
..."; "Put in yours below: an empty box counts the gray figure."; batch uz, track z11 below), and the even-rent sentence says "this rent" for our typical rent
("your rent" only for a rent typed here or on Expenses; critic e9 P1, 2026-11-14: the empty plan read "Renting ahead by
$101,610" as if it were about the person). Once saved the card names the guesses still in use ("Our guesses for now: the price, the rent, the rate, property tax and
insurance.", House down payment's `guessedWords`); "The figures" says "5 we guessed" while shut. Without `params.previews`
`compute` is exactly as before (module test; checked against the code before this change on nine invented households).

| box | estimator | formula and table |
|---|---|---|
| price, rate, property tax, insurance | `goals/house:price`, `:rate`, `:taxRate`, `:insuranceRate` | House down payment's README, "Our guesses in the boxes": the state's median home value (ACS 2025), Freddie Mac's 2026 average 30-year rate, the state's median tax over median value (ACS 2025), the state's HO-3 premium scaled to the price (NAIC 2023 x CPI) |
| rent | `property/rent-vs-buy:rent` | **A household that rents** (no home, no mortgage: the guesses module's `profileOf`) **with its rent on Expenses**: every housing row running today, a month, to the cent ("what you pay now, as on your Expenses page"; "our guess of your rent, ..." when every such row is our guess from Get started). Riley: **$950**. A housing row named for a mortgage ("Mortgage payment", "mtg", as cashflow/expenses reads one) means the household owns,
whatever Accounts holds: no rent on file (critic e9 F3: a $2,400 mortgage was taken for the rent). **Otherwise** the state's median gross rent x 0.897 (rent before utilities: the CE 2025 renters' rented dwellings over rent plus utilities without phones, `DERIVED.contractShare`), to $50 (R11): Ohio 1,155 x 0.897 = 1,036 -> **$1,050**; U.S. 1,557 x 0.897 -> **$1,400**. Tables `acs2025_median_gross_rent_by_state` (ACS 2025, B25064; read 2026-11-02), `ce2025_spend_by_housingTenure` (BLS Consumer Expenditure Survey 2025) |

Choices made here:
- **The rent is a typical rental, the price a typical owned home.** Rented homes are smaller on average than owned ones, so the
  two typical figures lean toward renting; the person's own rent, when the plan has it, is used first. Said here; no bedroom
  count is assumed (spec 16).
- **No gray figure without a sourced table**: down payment (20% stays in its box, as before, with "We start at 20%, which avoids
  mortgage insurance." under it while nobody typed it; critic e9 P2), years you would stay (10, "We start at 10 years."), the loan's
  length, upkeep (1% of the value, the usual rule), closing and selling costs, home and rent growth, renters insurance and the top
  tax rate open empty under "More details (optional)" with their help saying what an empty box counts ("Left empty, we count 6%:
  agent and fees."); HOA empty is none; the return keeps the plan's own mix.
- **The form asks for five boxes first** (price, rent, down payment, rate, years), the other thirteen under "More details
  (optional)" (docs/OPTIONAL.md R21); the line at the top names the gray tax and insurance figures folded there.

## The page, simple first (2026-11-14)
First view (batch uz, track z11, below): the answer as the headline with the home in one sentence (and the gray-figure line while nothing is saved, the guesses line after), then, while nothing is saved, "The figures"; the two figures after the
years, the chart, the first year a month, then, once saved, "The figures" (a part: open with its five boxes until saved, then shut with
"$400,000, $2,200 rent" or "5 we guessed" as its status; after "Compare" it stays open, R17), then "More on this" (`links()`:
"How much home can we afford?", "What is left on our mortgage?"). No hand-written `<details>` remain.

## Edge cases
- Dollars of each year (both sides alike, so the comparison holds without inflation adjustment).
- Help lines start as sentences ("Left empty, we use your plan's own mix, less tax along the way."; critic e9 P8). What
  each household holds at the end is the two tiles' own lines now ("the home sold, less the loan, plus investments"; "and
  invest the difference"), so the old "If the home were sold that year: ..." sentence went (batch uz, track z11).
- Mortgage insurance under 20% down, capital gains on the sale (usually excluded up to $250,000 / $500,000) and moving costs are not modelled.

## Share these figures (gap list, next 60, item 33; 2026-11-16)
One quiet tap away, at the foot of "The figures" (drawn only once a figure is typed, so never on the first view): "Only
these figures go in the link; nothing is sent until you send it." and an outlined "Share these figures", which hands
the link to the phone's share menu (or copies it, or shows it to copy by hand) and names what goes (fix round
2026-11-16, critics P1 to P4): "Link copied: paste it into a message. It carries the price and the rent, nothing else.
The other phone fills in the rest with its own figures, so its answer can differ." (all 16: "It carries the price, the
rent and 14 more figures, nothing else."; the household's own tax choices never go, so the second sentence stays when
they are set). The helper is `core/share-link.js` (its own rules and
tests: `tests/share-link.test.mjs`); this page's list is `SHARE_SPEC` in `view.js`.

What the link holds: `#/property/rent-vs-buy?share=` and `name:value` pairs: `price`, `rent` (rentMonthly), `down`
(downShare), `rate`, `stay` (years, 1 to 40 whole), `term` (termYears, 5 to 40 whole), `tax`, `insurance`, `upkeep`
(maintenanceRate), `hoa`, `buying` (buyCosts), `selling` (sellCosts), `growth` (appreciation), `rentup` (rentGrowth),
`renters` (rentersInsurance, a year) and `invest` (investReturn); money up to 100 million (HOA, rent and renters
insurance up to 1 million), percents 0 to 100 as typed. Never `itemize` or `marginalRate` (the household's own tax), never
a blank box (a blank return stays "your plan's own mix" on the phone that opens it), never anything else from the plan.
The invented example of the tests: `price:450000,rent:2400,down:15,rate:5.99,stay:8,term:30,tax:1.1,insurance:0.35,
upkeep:1,hoa:0,buying:3,selling:6,growth:3.5,rentup:3,renters:180,invest:5`: after 8 years buying comes out $26,380
ahead, buying pulls ahead after 6 years, and the two are even at a rent of about $2,190.

Opening a link: the page is drawn from a copy of the plan with the link's figures in `whatIfs.rentVsBuy` (this phone's
own tax choices kept, and every box the link leaves out kept as this phone's own figure or guess), under "Figures from
a shared link: nothing in your plan has changed.", "The link filled in 2 figures on this page." with whose the rest are
(critic F2: the same link answered $49,010 renting ahead on an empty phone and $14,400 on one that itemizes, with
nothing said): "The rest are our guesses for you." / "The rest are your own figures." / "The rest are your own figures
and our guesses." ("own" counts this phone's typed boxes and its own `itemize` and `marginalRate`, the spec's `stays`),
and the outlined "Keep these" and "Back to my own figures"; "The figures" is open (critic P5). While it shows, the
even-rent sentence says "this rent" for a rent from the link (the sender's), never "your rent" (a rent the link leaves
out is this phone's own and stays "your rent"), the two tax boxes are not drawn and "Compare" compares for this visit only (the boxes go into the address: "Compared for this visit: after 8
years, buying comes out ahead by $51,660. Nothing in your plan has changed." with the rent at $2,600). "Keep these" asks
first ("Keep the price and the rent in your plan? They take the place of yours on this page; your other figures stay as
they are. Undo puts yours back."), writes `whatIfs.rentVsBuy` once (the keys the link holds and nothing else: this
phone's own 7% rate, `itemize` and `marginalRate` stay, so the kept page answers as the visit did; critic F1: Keep had
blanked them) and says "Kept. After 8 years, buying comes out ahead by $26,380." with Undo. No formula is new: the answer is
this page's `compute()`; a percent travels x 100 and comes back / 100 exactly, money to the cent. Builder's choices as on
House down payment (its README, "Share these figures").

## Tests
`module.test.mjs`: the inputs and defaults, one year by hand, the itemized saving, the defaults' breakeven and the even rent, cheap and dear rents.
C9: the rent estimator (what a renter pays now, our guess there, an owner's state figure, no state, another currency), the
contract of all five keys, invariance (no previews: no new key, the same output), previews only in empty boxes, and the page
drawn: gray figures, the answer and the line counting them, opening writes nothing, "Compare" with empty boxes saves no figure
and no guess, S11, no guesses for another country or without `ctx.guess`; a housing row named for a mortgage is never the rent
(F3); the empty plan's answer said as an example, "this rent" for ours (P1); the help lines (P2, P8).
Share (item 33): the list and its round trip, the link of a sender plan full of invented names and balances holding
none of them (nor the tax choices), the other household's answer equal to `compute()` on the link's figures with its own
tax choices, unknown and malicious keys counted, nothing saved without Keep (Back to my own figures, Compare on a link,
Keep refused), Keep writing the page's keys once with Undo putting the plan back, the sentences, and invariance over
every invented household.

## Ideas / not yet
- Prefill from the home on Accounts and the rent on Expenses; mortgage insurance; a Monte Carlo of home prices.

## Said once (usability review, 2026-11-26, track a2)
- The tile "Buying pulls ahead" with no year in 40 reads "not in 40 years / Buying pulls ahead": the line under it,
  "renting stays cheaper", said the value again and is gone. With a year it is as before: "after 7 years / Buying pulls
  ahead / if you stay that long". Test: "ua a2 item 9".

## Words (batch ue, track e3, 2026-11-30; p3-proj-precision, p3-todays-dollars-two-meanings)
"Ahead by", "buyer" and "renter" after the chosen years are rounded on screen by retirement/projection's `roundShown` (the
design log's rule: nearest $100 under $100,000, $1,000 above): "$60,000 / buyer $146,000, renter $206,000" (was "$60,137 /
buyer $145,957, ..."). "Ahead by" is the difference of the two rounded parts, so the three figures shown add up (e3-P7: a
lead rounded on its own read "$104,000" over "buyer $187,000, renter $292,000"). The line under says "Not adjusted for
rising prices. Rounded." compute and the chart keep exact figures.

## The answer first (batch uz, track z11, 2026-12-07; usability review p3-rvb-hero, j57, j80)
- The first card's headline is the answer: "In this example, renting comes out ahead by about $105,000 after 10 years" while
  nothing is saved (the invented family), "Renting comes out ahead by ..." once saved or while a shared link shows, "Renting
  and buying come out about even after N years" when the lead rounds to $0. The lead is |roundShown(buyer) -
  roundShown(renter)| and who leads is the sign of that same rounded difference, never `atEnd.winner`, so the headline cannot
  disagree with the two tiles under it (`shareWords()` still uses `atEnd.ahead`, unchanged). Under it one sentence: "A typical
  Texas home of $320,000 with 20% down, against renting a similar one for $1,350 a month." (example; the state from
  `placeOf`, "U.S." with none) or "A $320,000 home with 20% down, against $2,200 rent a month." (saved), then the gray-figure
  or guesses line as before (R9 #5, never folded).
- "After N years": two tiles, "If you buy" (line "the home sold, less the loan, plus investments") and "If you rent" (line
  "and invest the difference"), each rounded by `roundShown`; the headline says the lead, the tiles the two wealths (the
  2026-11-26 rule against a tile saying its answer twice). The tile "Buying pulls ahead" went: one line says "Buying pulls
  ahead after N years, if you stay that long." or "Buying does not catch up within 40 years.". The even-rent verdict is word
  for word as before. The small line: "The renter invests what buying costs up front ($X) and each year, at Y% a year. Not
  adjusted for rising prices. Rounded."
- While nothing is saved (or a shared link shows) "The figures" is drawn right under the first card, so the five boxes and the
  one filled "Compare" are on the first screen (docs/OPTIONAL.md R8); once saved it sits under "The first year, a month",
  shut, open after Compare (R17). The page redraws from the top, so after Compare the answer is what the person sees.
- "More on this" rows name their pages ("House down payment", "Mortgage"; first-view S17).
- Tests: `tests/uz-z11-whatif.test.mjs`; `module.test.mjs` "ua a2 item 9" now pins the line and that no tile repeats it.

