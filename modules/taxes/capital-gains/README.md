# Capital gains  (`taxes/capital-gains`)

**Status:** usable (phase 6)
**Purpose:** Tax on what you sell this year: short against long, the 0/15/20% bands, the loss allowance, and how much gain still fits at 0%.

## Inputs
`taxes.gains` (`[{ id, name, proceeds, basis, held: "short"|"long" }]`, edited on the page), everything the Federal estimate reads; `extra: { amount, held }` (page state: one more hypothetical sale).

## Outputs
`rows[]` (each sale with its gain), `gains` (netted: netShort, netLong, netLoss, lossAllowed, carryForward and `carryover` { short, long, total }: the Capital Loss Carryover Worksheet of Pub. 550, through the Federal estimate's `lossCarryover`, so a year with taxable income below zero carries more than the loss over 3,000), `taxWithout`, `taxWith`, `taxOnGains`, `rateOnGains`, `shortTax` (the tax with the gains less the tax with the year's net short-term gain taken off; filing separately, each return's own net short-term gain comes off that return, `addIncome`), `niit`, `qualifiedLayers[]`, `zeroRoom` (long-term gain that would still be taxed at 0%), `thresholds`, `extra` (tax and rate on one more sale), `lossSaves`.

## Formulas
`netGains` in `taxes/federal/compute.js` (Schedule D netting); the tax on the gains is the whole return with the sales less the whole return without them (`federalTax`), so the 3.8% surtax and the stacking are included. The 0% room is found by pushing long-term gain until taxable income reaches the first threshold (iterated, because benefits taxation moves with it).

### On the Federal estimate's return (round 8 verify, 2026-11-06)
- **What:** every figure here (the tax the sales add, the room at 0%, the short-term tax, one more sale, the layers and the
  surtax) is worked on the return the Federal estimate shows: `known(plan, { today })` from `taxes/federal/known.js`, which
  puts in this year's IRA and 401(k) withdrawals, stock pay, the business at its profit, the rentals after costs and the IRA
  and student loan limits. "Without the sales" is `known()` of the plan with `taxes.gains` emptied, so a limit the sales move
  (an IRA deduction phased out by the gain) moves too. A household none of those steps change keeps `taxInputs()`' return
  exactly, so the answer keys and `tests/tax-pages.test.mjs` are unchanged. Without `today` the page works as before.
- **Why:** the widow (required withdrawal 16,078, Social Security 27,600, pension 22,800) was told 27,340 of long-term gain
  fit at 0%, beside the Federal estimate's 35,104 of taxable income. On that return 11,262 fit: 3,628 of gain pulls the last
  3,084 of her Social Security into tax (85% of benefits, IRC 86), then 7,634 more reaches the 0% line of 49,450 (Rev. Proc.
  2025-32 sec. 4.03). Selling 27,340 would have added about 3,020. One more 10,000 long-term sale adds 370.04 (Social
  Security taxed 23,460, AGI 72,338, taxable 48,188, all of the gain under the line; ordinary tax 1,240 + 12% x 25,788 =
  4,334.56 against 3,964.52).
- **Tests:** `module.test.mjs` "round 8 verify"; `tests/owner-sales.test.mjs` (Ana's short-term 10,000 on her separate
  return with the family's business in: 73,080 to 83,080 taxable, all at 22%, 2,200).

## Edge cases
Losses beyond 3,000 carry forward but the carry-forward is not stored for next year yet. Wash sales, collectibles (28%) and section 1250 gain are not modelled.

## Tests
`tests/tax-pages.test.mjs`, `module.test.mjs`.

## Ideas / not yet
- Read sales from the brokerage import (Phase 7 tax lots); carry the loss forward into next year's plan.

## Selling a rental (round 8 batch 6, landlord-4, 2026-11-06)
The Cost box's help adds: "Selling a home you rented out? Its cost is what you paid plus improvements, less the depreciation
taken (Rental analysis shows a year's), and the part of the gain from depreciation is taxed at up to 25%." Sources: IRS
Publication 527 (2025), "Depreciation reduces your basis for figuring gain or loss on a later sale or exchange" (read
2026-11-06); IRC 1(h)(1)(E), 25 percent on unrecaptured section 1250 gain (read 2026-11-06 at law.cornell.edu). The sale
itself (adjusted basis, the split of the gain, the released losses) is not worked yet (item 26's second part).

## Review fixes (round 8 batch 6, 2026-11-06)
- The Cost help says "less the depreciation taken, or that could have been taken": IRS Publication 527 (2025), Decreases to
  basis: "Depreciation you deducted or could have deducted on your tax returns" (read 2026-11-06); IRC 1016(a)(2) "allowed or
  allowable".
- `rentalSales: [{ id, sale, rental, depreciation, fromDepreciation }]`: a sale whose name names a rental on Rental analysis as
  whole words ("Condo sale" for Condo) carries the depreciation taken to today (property/rental `depreciationTaken`) and the
  part of its gain that makes, min(depreciation, gain), taxed at up to 25% (IRC 1(h)(1)(E)). The page then says "If “Condo sale”
  is the sale of Condo, your rental: about $44,291 of its gain is depreciation taken back (Rental analysis), taxed at up to 25%, not at the long-term
  rates, so the tax will be more than shown." The tax figures do not split it yet (item 26's second part).
- Test: "batch 6 review" in `module.test.mjs`.

Review fixes (2026-11-07): the 3.8% surtax threshold is the filing status's own (`thresholds.surtax`, from the federal data: $200,000 single, $250,000 together, $125,000 filing separately); "ordinary" is "your other income" and "your regular rates".

## Stress test 2026-11-11 (touch and input)

- `hasIncome` (compute: the return without the sales has gross income). With no income and no sale: a filled "Add your income", no $0 tiles, no "what one more sale" card (T3).
- The "If you sold one more thing" boxes redraw only the answer under them, so the tap that leaves the Gain box still lands on a chip or the list (x-3, x-redraw-on-change).
- "Remove this sale" asks first, naming the sale (x-4).

## A blank entry in the sales list (smart guesses C11, 2026-11-15)
- The year's sales come from `netGains` (taxes/federal `salesOf`): an entry that is not a sale (a null, an empty object, a
  name with no figures) is left out, so the page draws as if it were not there, and its own empty state when nothing else is
  on the list. Edit and Remove find a sale by `x?.id`, so a blank entry before it no longer stops the tap.
- The hero's first sentence (`leadOf`) is the net gains, or the net loss, or, when the sales net to nothing (a fund sold for
  what it cost, or a gain and a loss that cancel), "Your sales come out even: no gain or loss overall", never an empty lead
  before the full stop (it read ". The 0% band is used up; ...").
- Tests: module.test.mjs "C11 r1 P2"; taxes/federal module.test.mjs "C11 gains" and "C11 r1 F2".

## One filled button with nothing on file (whole-app sweep x3, 2026-11-16; tests `tests/sweep-x3.test.mjs`)
With no income and no sale on file, the hero's "Add your income" is the page's filled button (the page needs the income first);
the empty sale form, whose "Add sale" was a second filled button, now waits behind an outlined "+ Add a sale" (its Cancel folds
it back). With income on file the empty form stays open as before. The empty plan's first view went from 330 words and 2 filled
buttons to 253 and 1 (counts file lowered).

## Before any sale (usability review 2026-11-26, p9-cg-zeros)

With income on file and no sale this year the hero asks "Selling something this year?" and says the one figure the
page already works out ("You could sell up to $78,180 of gain at 0% tax this year." for the retired couple, or "Your
income already uses up the 0% rate, so a gain this year pays 15% or more."), with the sale form open right under it.
The four tiles and "If you sold one more thing" appear once a sale exists; the rates paragraph moves into "How the rates
work". No figure changed (compute.js untouched).

Fix round (c3 P8, P18): while there is no sale the "If you sold one more thing" calculator is one quiet tap away under "Try a
sale first" (nothing is saved; adding a sale changes the Federal estimate). The cost box's rental-depreciation help shows
only for a plan with a rental.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Remove this sale" goes at once (no pop-up): "100 VTI removed from this year's sales." with one Undo.

## After a save, and the first card (usability review 2026-11-26: p9-cg-after-add, p9-hero-density-everywhere, p9-notice-wording-help)
- **The green line names the new answer** (docs/OPTIONAL.md R7), worked on the next draw from the plan as saved, so its tax is
  the headline's own figure (`taxOnGains`, `lossSaves`): "Sale added. Index fund, a $10,000 long-term gain. Your 2026 sale now
  adds about $1,560 of tax." The year's first sale reads "Sale added. Your first this year: ..."; several sales "Your 2 sales
  in 2026 now add about ..."; a net loss "... now take about $X off your tax, and $Y of the loss carries to next year."; sales
  that add nothing "... now add no tax."; Save changes "Sale saved. ..."; Remove this sale "100 VTI removed from this year's
  sales." and then the same tax words ("With no sale on file for 2026, your sales add no tax." for the last one). Each has one
  Undo (`ui.undoable` for an add or a change, `ui.removeWithUndo` for a remove); the line after Undo is the kit's ("100 VTI is
  off the list again.", "100 VTI is back as it was.", "100 VTI is back.").
- **Where it stands:** right under the row it names, between two runs of the list (not a row of its own, so the shell's
  "changed row" is the sale itself; design log 2026-11-26 "After Add or Remove, the changed row"); after a remove, where the
  row stood; with no row left, under the headline. The page also asks for the row and its line to be on screen together
  (`ui.reveal` of the two, only when they are not already): at 320 px the shell had brought only the line under the top bar.
- **The first card** is the headline and about 25 words: the first sentence (`leadOf`, unchanged) and "$X more long-term gain
  would still pay 0%." or "More long-term gain pays 15% or more."; with no income and no sale, "Add what you earn first, then
  this page works out the tax on what you sell." and "Add your income". The year's rates paragraph and the four notes on how
  the rates work moved into one shut part, "How this is worked out · 0, 15 or 20%" (`core/ui/more.js`, kind "how").
- **Plain words:** "Schedule D, the form that lists sales"; "An extra 3.8% tax on investment income" (was "The 3.8% surtax");
  the tiles say "the extra 3.8% included" and "0, 15, 20% and the extra 3.8%".
- Pure helpers in `view.js` (additions): `taxWords(d, money)`, `saleWords(row, money)`, `savedLine(d, { kind, id, first }, money)`.
- No figure changed (compute.js untouched). Tests: `tests/uk-k4-capital-gains.test.mjs`.

## Plain rates, a money box and a way on (usability batch uu, track u5, 2026-11-26; p9-cg-question, p9-cg-whatif-layout, j76 item 5)
- The 0% rate in plain words, the figure and its place unchanged: before any sale "You could sell up to $78,180 of gain on things
  held over a year and pay no tax on it." (retired couple) or "Your income already fills the tax-free room, so a gain this year pays
  15% or more." (the invented family); with sales "$X more gain on things held over a year would still be tax-free."
- The Cost help no longer repeats its label: "fees included; the broker's statement calls it "cost basis"." (the rental sentence
  after it stays).
- The what-if amount is `ui.moneyBox` ("$10,000"; blank counts as 0); a chip writes "25,000" into it. A change still sets the
  what-if, marks the chips and redraws only the answer (x-3). The chips carry `dataset.amount`. The answer stands 12px under the
  boxes (inline style on this page only).
- "More on this", last, when there is income or a sale: "Which shares should I sell first?" (Tax lots and harvesting) and "What will
  I owe in April?" (Federal estimate).
- Tests: `tests/uu-u5-hsa-gains.test.mjs`; the two ledes in `tests/uc-c3-empty-pages.test.mjs`.
