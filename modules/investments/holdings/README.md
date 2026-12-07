# Holdings  (`investments/holdings`)

**Status:** usable (phase 7)
**Purpose:** What you hold in each investment account, what it is worth and what you paid; type it in or import the brokerage's positions file.

## Inputs
`holdings` (`[{ id, accountId, symbol, name, shares, price, priceAsOf, costBasis, assetClass ("" = worked out), expenseRatio, yield, lots, paysEvery? }]`; `paysEvery`: how often it pays, "How often it pays" under More details, read by Dividends' Month by month, written only when chosen), `accounts` (the invested types: brokerage, 401(k), IRA, Roth, HSA, 529, crypto), `data/funds.js` (about 100 common funds: class, expense ratio, typical yield, the split of balanced funds).

## Outputs
`compute()`: `items[]` (each holding enriched: value = shares x price or the cost when unpriced, class and `mix` (a target-date or balanced fund is split into US/international/bonds), expense ratio, yield, yearly fee and income, gain, account and tax bucket), `total`, `costTotal`, `gain`, `byAccount[]` (value against the Net worth balance), `byClass[]`, `stockShare`, `classifiedShare`, `unknown`, `unpriced`, `warnings`. Also `differs(a)` (an account of `byAccount` whose holdings are in and more than $500 and 2% away from its Net worth balance) and `gapWarning(a)` (that warning's words, which the page says on the account's card instead), `classify(symbol, name, year, ownClass)`, `targetDateMix(targetYear, thisYear)`, `parsePositions(text)` (Fidelity, Schwab, Vanguard and similar exports: finds the symbol/name/quantity/price/value/cost/account columns, drops totals and pending rows, treats the sweep line as cash), `mergePositions(holdings, rows, accountId)`.

## Formulas
Target-date glide used for a fund named with a year: 90% stocks 25+ years out, gliding to 50% at the year and 30% seven years after; stocks split 60/40 US/international. Bonds are the rest after rounding, so the parts add to 100% (the 2030 fund used to add to 101%, 2026-11-02). Unknown symbols stay "not classified" until the owner picks a class (a warning says so). Vanguard's Target Retirement funds (Investor shares, VTINX and VTWNX to VSVNX) are known by ticker alone: tickers and years from Vanguard's Target Retirement page (investor.vanguard.com/investment-products/mutual-funds/target-retirement-funds), checked 2026-11-02. That page gives no fee or yield, so both stay unknown until typed. The Income fund gets the glide's end mix (30% stocks), the app's own assumption, as for every dated fund.

## The page (simple first: opt spec 6.1, done 2026-11-15 with gap list, next 60, item 8)
- The add form asks five boxes: In which account, Symbol, Shares, Price a share, What you paid in all. Name, Kind of
  investment, Expense ratio and Yield wait under "More details (optional)" (the form kit's fold, `more: true`): what Save
  writes is the same with the fold open or shut (R22; the module test compares the record with 154a597's keys). A holding
  with no kind yet (its pill says "kind not known") opens its form with the fold open, so the box it needs is in view.
- "Import a positions file" is one quiet card drawn by `core/ui/more.js` (`part`, kind `own`, `card: true`, status "from
  your brokerage"); its title is pinned in `qa/first-view-lib.mjs` PINNED_TITLES (the opt spec's own words). After an
  import it stays open with its green line at its top, where the thumb is (R17); adding a holding with the form leaves it
  shut (S11 in `module.test.mjs`).
- The first view of the empty list went from 116 words and 9 boxes to 85 words and 5 boxes (the families' worst,
  `node qa/first-view-node.mjs investments/holdings`), so its entry left `tests/first-view.known.json`.

## Your own labels (gap list, next 60, item 44; 2026-11-15)
- The form has "Your own labels" under "More details (optional)" with a chip for each label already used in the plan;
  the rules and the box are Net worth's (`balance/net-worth/labels.js`, `labels-view.js`; README there). Saved as
  `holdings[].labels` only when there are some; an emptied box removes it; the green line says "Labels: kids." or "No
  labels now.".
- Once a holding, or an account that holds one, carries a label, one row of chips ("All holdings", then each label)
  sits above the account cards. A tap lists only the holdings that carry the label or sit in an account that does
  (`byLabel`), hides account cards left empty, and says one line per case: "2 holdings labeled kids: $117,600." (one
  holding: "1 holding labeled ...") for Sam and Lee with BND and VNQ labeled; "1 holding in an account labeled
  retirement: $90,000." when all are listed for their account's label ("in accounts labeled" for two or more); and
  "3 holdings labeled kids: $151,000. 2 of them are listed because their account is labeled kids." when some are
  (Brokerage and VTI labeled kids; critic P1, 2026-11-15: a holding with no pill of its own must not look labeled by
  mistake). `byLabel` gives `own` (how many carry the label themselves) and `accounts` (how many accounts the others
  sit in) for those words. The total at the top stays the whole list's; nothing is written (a module variable for the
  visit; a save that leaves the holding outside the label shown puts the list back to all). A holding's own labels
  show as pills on its row, and an account's labels as pills on its card's line, all labels shown or one.
- `holdingLabels(plan)`: the labels on holdings and on the accounts that hold one (an account with nothing in it offers
  no chip here). `compute()` is unchanged; a holding's `labels` rides along in `items[]` as every field of the record does.

## Edge cases
Prices are whatever was typed or imported (no market data); the page shows when. A holding pointing at an account that is no longer an investment account is flagged. Import updates matching symbols in the chosen account and adds new ones; holdings the file does not list are left alone.

## Tests
`tests/investments.test.mjs` (the three positions fixtures `qa/fixtures/positions-*.csv`, classification, totals), `module.test.mjs` (the five boxes and the fold, the same record open or shut, the importer as a part and S11, How often it pays, the labels: save, removal, words, refusal and its words, the filter, the three cases of its line, the account's pills).

## Ideas / not yet
- Price lookups (would need a market-data service: the app has none by design), lots from the brokerage's cost-basis export, crypto and employer-stock pages.
- A coin changed, moved or removed here keeps its crypto account's balance equal to its coins (shares x price), as the Crypto page does; the last coin removed takes its value off (review of the stress-test fixes: a change reached from Crypto's "Change or remove" left the wallet at its old balance).
- A fund's shares cannot go below the shares in its lots (held with words at the box); a row tap opens its form and only Cancel or Save closes it (a quick second tap shut it).
- A holding whose one lot holds every share (Crypto makes it from the purchase date): fewer shares and a new "What you paid in all" follow into that lot, and the confirmation says so; more shares stay outside it (their purchase date is unknown) and the confirmation says to add them on Tax lots; 0 shares is refused with a pointer to "Remove this holding" (claude-r N1 and its check).
- Fewer shares with the cost left the same keeps the cost (right for a typo); the confirmation adds "If you sold some, lower What you paid in all by what those shares cost" (claude-r N8). More shares than the one lot holds: the confirmation says to add their purchase and cost on Tax lots, which then raises "What you paid in all" (N6).
- More shares on a fund without lots, cost left the same: the confirmation says to add what the new shares cost to "What you paid in all".

## The first step (usability review 2026-11-26, p6-empty-hops)

With nothing to show yet the hero says what the page is for, then the shared first step of `holdings/first.js`: "Start
with the account you invest in; then the funds inside it." and one filled button chosen by what is missing: "Add an
investment account ›" (Net worth's add form for an investment) when no 401(k), IRA, brokerage, HSA or 529 is on file, or
"Type your first fund ›" (Holdings, whose add form is open while the list is empty) when one is.

Fix round (c3 P14): `firstLine(plan)` says "Your accounts are in. Now the funds inside them." once an investment account is
in (the family read "Start with the account you invest in" over "Type your first fund"); Fees, Asset location, Rebalance and
Glide path use the same first step.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Remove this holding" goes at once (no pop-up): "VTI and its 2 lots removed from Brokerage." with one Undo that brings the holding and its lots back.

## The total once; a failed add; the line under the new row (usability review 2026-11-26, p6-holdings-first-view, p6-holdings-add-errors)
- The headline says the total ("$969,500 invested"); the tiles add up to it: "What you paid" $738,900 and "Gained so far"
  $230,600 ("up 31.2%"), then "In stocks". The gain has no sign (its label says "Lost so far" and "down 18.0%" for a loss),
  so it stays on one line in a tile two across at 390 px with `ui.stat` as it is ("+$230,600" broke after the comma). With
  nothing paid typed there is no paid or gain tile, and the line under the headline says "what you paid is not typed yet".
  That line no longer repeats the gain and the share in stocks.
- Which balance the plan uses: Net worth (and every page after it) counts the account's own balance, never the holdings.
  When the two are far apart (`differs(a)`, the same bar as the warning), the account's card says "Your plan counts this
  account at $140,000, its balance on Net worth; these holdings add up to $151,000." with "Change the balance on Net worth ›"
  (Net worth's `?edit=` form, `back=investments/holdings`); the warning at the top is not drawn again. No one-tap "use the
  holdings" save: none exists today. A small gap (prices moved since the balance was typed) says nothing.
- A failed add: the boxes are required, so the form kit says "Choose one first." / "Fill this in first." at each box and
  "3 boxes need a fix: In which account; Symbol; Shares." over the buttons, the form's heading in view (checked by a walk
  that waits a second between taps; the reviewer's second tap fell inside the shell's 0.8 s tap guard). What the kit lets
  through is said at the box too: a symbol of spaces ("Type the symbol, like VTI."), no account ("Pick the account it is
  in."). With one investment account it is already chosen.
- After an add or a save the green line sits right under that row (`ui.atRow`), and the row and line are brought into view
  together; a plain line goes after 5 seconds. A holding whose kind is not known adds "What kind of investment is it? Pick
  one so Allocation can count it." with one outlined "Pick its kind", which opens its form (More details open). A line
  whose row a label chip hides is drawn at the top as before. Tests: `tests/um-m4-holdings.test.mjs`.

## Pills that wrap, "No price yet", "kind not known" (usability batch ur, track r2, 2026-12-07)
- The holdings lists carry the class `hl-list`; a `<style>` the page draws (scoped to that class; base.css untouched) lets
  the kind pill and the label pills wrap (`white-space: normal; max-width: 100%`), so "Balanced or target-date fund" and
  "Other (gold, commodities, crypto)" never run over the value at 320 px.
- A holding with no price and nothing under "What you paid in all" shows a muted "No price yet" where its value would read
  $0. The headline, the tiles and compute() are unchanged (compute.js is not touched).
- A holding of unknown kind has the amber pill "kind not known" (it said "pick a class").
- Tests: `tests/ur-r2-holdings.test.mjs`.

## Each holding not counted is named, with the box that fixes it (usability batch uw, track w2, 2026-12-07)
Review findings p6-unpriced-holding, p6-unknown-class-hidden and p6-holdings-first-view. View only: compute.js and first.js
are unchanged (13 investment pages, Crypto and the tax pages read them); the view reads compute's flags and does no sums.
- "Not counted" = a holding with no price and nothing under "What you paid in all" (`!priced && !(costBasis > 0)`). Only
  such holdings: the headline is "VTI has no price yet" ("2 holdings have no price yet"), the lede "Type the price of one
  share (it is on your statement) so it counts.", no tiles (they read "0% In stocks"), and the account line "Brokerage
  (taxable) · 1 holding, no price yet" (it said "$0 in 1 holding"; the Net worth gap notice says "these holdings have no
  price yet" in place of "add up to $0"). Some counted, some not: "$969,500 invested" / "9 funds and stocks in 4 accounts;
  VXUS has no price yet, so it is not counted."
- One notice per problem, each with one outlined button: "VTI has no price yet, so it is not counted." with "Add VTI's
  price" (opens VTI's form with the cursor in Price a share); "ACME ($90,000) has no kind yet (stocks, bonds and so on), so
  Allocation, Rebalance and Stocks by age leave it out." with "Pick a kind for ACME" (opens its form, More details open).
  Several: "2 holdings have no price yet, so they are not counted: VTI and BND." A holding priced from its cost only keeps
  compute's own sentence ("1 holding has no price, so its cost stands in for its value.", counted over those holdings only).
  compute's two general sentences are matched and not drawn; every other warning is drawn as before.
- The "In stocks" tile's sub line says what the share leaves out: "not counting ACME" ("not counting 2 holdings"), else "of
  all your holdings" (it said "of what is classified"). Its value and label are unchanged; the tiles still add up.
- The form refuses a holding with both Price a share and What you paid in all blank, at the price box: "Type the price of
  one share (it is on your statement), or what you paid in all, so this holding counts." An edit is held the same way (an
  imported row with neither is fixed by typing its price).
- First view: the lede is "8 funds and stocks in 4 accounts." (the builder's "Allocation, Fees, Dividends and the tax pages
  all read this list." went); with holdings the hero carries an outlined "+ Add a holding" that opens the form at the foot
  and puts the cursor in its first box (the foot button stays). The empty lede is "The funds and stocks in each investment
  account. Type them in, or import the file your brokerage exports." Tests: `tests/uw-w2-holdings-named.test.mjs`.
