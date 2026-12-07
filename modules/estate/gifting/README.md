# Gifting  (`estate/gifting`)

**Status:** usable (phase 8)
**Purpose:** Gifts you plan or have made, against the yearly amount each giver can give each person tax-free; what needs a gift tax return and how much of the lifetime exemption it uses; front-loading a 529 college plan with five years of gifts at once.

## Inputs
`household.people` (the givers: the adults), `estate.gifts`. Writes `estate.gifts[]`: `{ id, to, from (a person id or "both"), amount, year, kind: "cash"|"529"|"other", superfund (529 only), notes }`.

## Outputs
`compute(plan, { today })` -> `{ year, annualExclusion, lifetimeExclusion, givers, couple, gifts[], byYear[], thisYear, lifetimeUsed, lifetimeLeft, superfund: { perGiver, couple }, count, warnings }`; `byYear[].rows: [{ to, giverId, giverName, counted, room, over }]`, `overTotal`, `needs709`.

## Data
`data/transfer-tax.js` (shared with estate/estate-tax), from 2011 (`FIRST_YEAR`; gifts are entered from then): the basic exclusion ($5,000,000 in 2011 ... $11,180,000 in 2018, $12,920,000 in 2023, $13,610,000 for 2024 and $13,990,000 for 2025, each year's revenue procedure and the Instructions for Form 706 (Rev. July 2026) table; $15,000,000 for 2026 under Pub. L. 119-21, the One Big Beautiful Bill Act); the annual exclusion ($13,000 in 2011-2012, $14,000 in 2013-2017, $15,000 in 2018-2021, $16,000 in 2022, $17,000 in 2023, $18,000 for 2024; $19,000 for 2025 and 2026 under Rev. Procs. 2024-40 and 2025-32; all read 2026-10-31); the IRC 2001(c) rate schedule; the five-year 529 election; and the states with an estate or inheritance tax. Later years carry the latest figure forward until the table is updated.

## Formulas
- A gift "from both" is the couple's consent to split gifts for its year (Form 709), and the consent covers every gift either spouse made to someone else that year: in a year with a gift from both, every gift is counted half each (IRC 2513(a)(2): "all such gifts made during the calendar year by either"; 26 CFR 25.2513-1(b)(5); the Form 709 instructions: "you must split all gifts made by you and your spouse to third-party donees"). The page marks those gifts and says why. In other years a gift is the named giver's, or the first adult's.
- 529 gifts: after splitting, one total per giver, child and year (IRC 529(c)(2)(B): "such aggregate amount"). With `superfund` ticked on any of them and the total over that year's exclusion, up to 5 x the exclusion is counted a fifth a year for five years and anything above it in the first year (proposed 26 CFR 1.529-5(b)(2); the Form 709 instructions: "up to $95,000"). At or under the exclusion there is nothing to spread (the statute's "exceeds"): it counts in its own year, and the page says so.
- Per year, per recipient and giver: counted = the sum; room = exclusion - counted; over = counted - exclusion (> 0).
- Lifetime exemption used = the sum of "over" per giver; left = max(0, the exemption - used) (a used-up credit leaves 0, IRC 2505). Gift tax is due only once it is used up (not modelled).
- A gift tax return (Form 709, due April 15 of the next year) is needed in a year with anything over, or with a split gift or a 529 election starting.
- `splitOnly` (a year's return is due only because of the split): the year needs a return, nothing is over, no 529 is spread, and counted without the split (a gift "from both" as the first adult's, every other gift as its giver's) each person's total from each giver is within that year's yearly limit. The page then says the return is due only because the gifts are entered as split, and that from one of you no form is needed (gift splitting is an election made on Form 709, IRC 2513(b); without it a gift within the yearly limit needs no return, IRC 6019).
- The new-gift form starts on the first adult as the giver, not "Both of us": a split is an election that always needs a return, so it is a choice, not a default (stress test 2026-11-11, x-3: a couple's $500 birthday gift asked for Form 709). The amount is required (1 to 1,000,000,000): a blank amount was saved as $0 and said "added".

## Edge cases
- Gifts to a spouse (unlimited for a US-citizen spouse), tuition and medical bills paid directly (IRC 2503(e)) do not count: the page says so; they are not entered.
- Names are matched case-insensitively per recipient.

## Tests
`module.test.mjs`: the federal figures and carry-forward, the rate schedule's bases, the 529 front-load amounts, gifts against the limit (split, spread, the excess in the first year, the lifetime exemption used, Form 709 years, the over-cap warning). The figures for 2011-2023, a year with a gift from both splitting every gift, 529 totals (at or under the limit, one total, one cap). `tests/golden-estate.test.mjs` checks the page against 1,000 gift plans of an independent answer key (`tools/golden_estate`).

## Ideas / not yet
- Gifts read from the bank files (transfers to family).
- The 709 summary as a printable page.

Review 2026-11-06 (round 7): the 529 warning and note ("Cy's 529 from you in 2026"), a gift's givers ("You and your spouse"), the over-the-limit line ("Gift tax return: you are $55,000 over in 2026") and the lifetime-exemption line ("you $55,000, your spouse $0") say you/your for the unnamed first adult ("Me") and "your spouse" for the setup's "My spouse"; typed names read as before, and the "From" picker keeps the names as labels (core/words.js). Words only: no figure or rule changed. Test: "the first adult left unnamed ("Me") in a couple: the 529 warning and note say from you".

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Remove this gift" goes at once (no pop-up): "The gift to Cy removed." with one Undo.

## Form first (usability batch um, track m5, 2026-11-26; p10-05, p10-15)
The first card is the heading and one sentence from `compute()`'s `annualExclusion` ("In 2026 each of you can give $19,000 to as many people as you like ($38,000 together), with no tax and no paperwork."). The gift tax return (Form 709) and the lifetime exemption, school and medical bills, and the 529 five-year front-load wait, word for word, in the shut part "Bigger gifts and school bills" (`part()` of core/ui/more.js, id `rules`, kind "item", status "3 rules"). With nothing on file the add form opens at To whom, Amount, Year and From, with "Add gift" on the first screen at 390 px; What, the 529 tick and Notes wait under "More details (optional)" (a new gift's Money does not open it: `moreHeld: false`; a 529 spread over five years opens it when changed). With gifts the list leads, the form waits behind "+ Add another gift" and the rules card goes last. Tests: `tests/um-m5-estate-forms.test.mjs`, and "S11" and "opening the rules part writes nothing" in `module.test.mjs`. Words only: no figure or rule changed.

**Usability review ur, r3 (2026-12-07; p10-11).** With no people on the plan the form draws no From box (a list with
nothing to pick); a gift saved then has `from: ""` (a gift being changed keeps its own), which compute() and Estate tax
read as from you, as before. With one adult or more the From box is as before (a couple still has "Both of us, split half
each"). "More on this" is drawn by `links()` of core/ui/more.js, still the page's last card: "Could your estate owe estate
tax? / Estate tax" and "What will college cost? / Education (529)", in place of two outlined buttons. Test:
`tests/ur-r3-more-on-this.test.mjs`.


## The answer first, with gifts (usability batch uz, track z5, 2026-12-07; p10-01, p10-05)
Nothing on file: unchanged (the sentence, "Bigger gifts and school bills . 3 rules", the open form with Add gift filled).
With gifts the first card is a hero drawn by `giftingHero(d, money)` in view.js from compute()'s fields only (no new formula),
for the first year `b` in `byYear` whose `needs709` is true:
- no such year: "Your gifts need no tax and no forms"; "In <year> you give <sum of thisYear.rows' counted> in all, each within
  the <annualExclusion> a giver can give one person." (no gift this year: "Each is within the yearly <annualExclusion> a giver
  can give one person."). Filled button: "Could the estate owe estate tax? ›" to Estate tax, and that row leaves More on this.
- `b.overTotal > 0`: "Your <b.year> gifts need a gift tax return (Form 709), but no tax"; "<overTotal> is over the yearly limit
  and uses part of your lifetime exemption; the form is due April 15, <b.year + 1>."
- `b.splitOnly`: "Your <b.year> gifts need a gift tax return only because they are split"; "Entered as from one of you, no form
  is needed: tap the gift and change From."
- a return with no overTotal: a 529 spread that year ("Spreading a 529 gift over five years is chosen on that form, due April
  15, <b.year + 1>.") or gifts split between a couple ("Splitting the gifts between you is chosen on that form, ...").
- any `lifetimeLeft` at 0 (checked first; no household in qa/ reaches it): "Your gifts go past the lifetime exemption: gift
  tax may be due".
With a return the filled button is "See the gift tax returns": it scrolls to "Gift tax returns to file" (`ui.reveal`) and
writes nothing. The yearly limit is per person given to, per giver, so the page never says a household total. The two
tiles are gone: the year's total is in the lede; "Lifetime exemption left: $X, the lower of yours." is the last line of the
rules part (status still "3 rules"). "Lifetime exemption these gifts use" names only givers whose `lifetimeUsed` is above
0 and is left out when none is. Order under the hero: Your gifts, Gift tax returns to file, the add form behind "+ Add
another gift", the sentence and rules card, More on this. Tests: tests/uz-z5-gifting-inheritance.test.mjs.
