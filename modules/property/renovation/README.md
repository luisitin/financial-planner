# Renovation  (`property/renovation`)

**Status:** usable, phase 7
**Purpose:** A home project against what it adds to the home's value, and the cheapest way to pay: cash, a home-equity line, a cash-out refinance or a loan.

## Inputs
- `whatIfs.renovation = { project, cost, recoup, helocRate, helocYears, refiRate, refiYears, refiCosts, loanRate, loanYears }` (all optional; defaults in `DEFAULTS`).
- The largest property account (the home), the largest mortgage with its rate and payment (`balance/liabilities`).
- Usable cash and the emergency target (`balance/liquidity`); the federal estimate (itemizing, top rate); the plan's
  blended return (`insurance/term-vs-permanent` `planReturn`).

## Outputs
`{ inputs, project, cost, recoup, valueAdded, equityChange, home: { name, value, mortgage, equity, borrowable } | null, mortgage, itemizes, marginal, discount, ways: [{ id, label, monthly, interest, fees, deductible, taxSaved, today, cost, note, risk, fits }], cushion, best, previewed? }`.
`compute(plan, { today, previews? })`: `previews` and `previewed` are in "Our guesses in the rate boxes" below. Also exported: `PREVIEWED`, `PREVIEW_KEYS`.

## Formulas
- Value added = cost × the share it adds back: national averages from the 2024 Cost vs. Value report (Zonda,
  Remodeling magazine), rounded to 5% (`PROJECTS`), or your own.
- A loan: level payment `pmt(rate/12, years×12, amount)`; month by month, interest = balance × rate / 12.
- **In today's dollars** (how the ways are ranked): every payment discounted at the plan's blended return,
  Σ payment / (1 + r/12)^m, minus the cash received, less the tax the interest saves discounted the same way
  (top rate × deductible share × Σ interest / (1 + r/12)^m, only when itemizing). Cash = 0. The best is the cheapest that
  fits, a later way winning only when cheaper by more than $1.
- Home-equity line: the cost over `helocYears` at `helocRate` (default 8%, 10 years); borrowable = value × 85% − mortgage
  (lenders' usual combined limit).
- Cash-out refinance: a new loan of mortgage + cost + closing costs (default 3% of mortgage + cost) at `refiRate` over
  `refiYears`, against keeping the old mortgage on its own payment: the payment change, the extra interest (negative when
  the new loan costs less interest), and in today's dollars PV(new payments) − PV(old payments) − cost less the tax change.
  It fits only when the new loan is at most 80% of the home's value (`refiLtv`; HUD Mortgagee Letter 2019-11, FHA cash-out
  refinances: "The maximum LTV is 80 percent of the Adjusted Value", read 2026-10-31; other lenders' limits were not
  checked, and a VA loan can go higher). Until 2026-10-31 it used the line's 85% test without its own costs.
- Personal loan: `loanRate` (default 12%) over `loanYears` (5).
- Tax: interest on home loans used to "buy, build or substantially improve" the home is deductible when itemizing
  (IRC §163(h)(3)(B)), on home debt up to $750,000 ($375,000 filing separately: §163(h)(3)(F)(i)(II); IRS Pub. 936 (2025):
  "For debt secured after December 15, 2017, the limit is $750,000 ($375,000 if married filing separately)"). The share of
  the interest that counts (`deductibleShare`) = 1 up to the limit, else limit ÷ home debt, by the balances at the start
  (Pub. 936's worksheet uses each year's average balances; an older mortgage under the $1 million limit is not told apart).
  Line: saved = (interest × the share of (mortgage + cost) − the mortgage's interest while the line runs × what its own
  share falls by) × top rate: Pub. 936 Table 1 puts the limit's share on all the home's interest (lines 12-15, "Divide the
  amount on line 11 by the amount on line 12 ... Multiply the amount on line 13 by the decimal amount on line 14"), so a
  line that takes the home debt past the limit also costs the mortgage part of its deduction (until 2026-10-31, only the
  line's interest was limited). Refinance: the closing costs rolled in were not used
  to buy, build or improve, so their interest never counts (Pub. 936: "Any additional debt not used to buy, build, or
  substantially improve a qualified home isn't home acquisition debt"): saved = (the new loan's interest × min(mortgage +
  cost, limit) ÷ new loan − the old mortgage's interest × its share) × top rate, negative when the refinance gives up
  deduction. Only if the federal estimate itemizes. Until 2026-10-31 there was no limit, the closing costs' interest
  counted and a lost deduction showed as 0.
- Cushion: usable cash − cost, in months of essential spending.
- Blank inputs take `DEFAULTS`: the line 8% over 10 years, the refinance 6.5% over 30 years with 3% costs, the personal
  loan 12% over 5 years, the line's 85% combined limit, the refinance's 80%.

## Our guesses in the rate boxes (smart guesses C9 second stage, 2026-11-14; spec 12.1 "K3 previews")
An empty **Refinance rate** or **Personal loan rate** box shows our guess in gray with one line under it. The ways to pay count
it while the box stays empty, on this page only, and say so beside the rate: "11.9% (our guess) over 5 years; not backed by
your home", "the whole $265,000 mortgage at 6.5% (our guess) for 30 years, ..." (Ana and Bo, the family). An empty box saves
`null`, never the figure, and no `plan.guesses` entry is made; opening the page writes nothing. Without `params.previews`
`compute` is exactly as before (module test, on five plans); the "(our guess)" words are written only for a previewed rate.

| box | estimator | formula and table |
|---|---|---|
| refinance rate | `goals/house:rate` (House down payment's) | Freddie Mac's average 30-year fixed rate of the newest year in the table, 2026 so far **6.53%** -> **6.5%**, "Our guess: the average new 30-year rate so far this year." Table `pmms30_annual_average_by_year` (Freddie Mac PMMS, weekly figures to 2026-11-05, read 2026-11-07); House down payment's README has the rest |
| personal loan rate | `debt.loan.rate` (the guesses module's) | the Federal Reserve's average bank rate on a 24-month personal loan, **11.9%**, "Our guess: the average bank rate on a two-year personal loan." Table `auto_personal_rate_fed_g19` (G.19 Consumer Credit, "Terms of Credit", release of 2026-10-07, 2026 Q3, read 2026-11-02) |

Choices made here:
- **A purchase loan's rate for a cash-out refinance.** Cash-out refinances often price a little above a purchase loan; no table
  of them is bundled, so the gray figure is the year's average new 30-year rate and its line says so. It equals the old
  default (6.5%) today; the difference is that it is now sourced and follows the table.
- **A two-year loan's rate over five years.** G.19 publishes the 24-month personal loan; the page's length stays 5 years
  (said in its help line), and the line names the two-year loan.
- **No gray figure without a table**: the home-equity line's rate and years (8%, 10 years), the refinance's length and closing
  costs (30 years, 3% of the new loan) and the personal loan's length (5 years) open empty, each help saying what an empty box
  counts ("Left empty, we count 8% a year."). Before, "The offers" opened with every default typed in its boxes and saved them
  as the person's.
- **The figures**: one form instead of two folds. The project (what, cost, value it adds) first; the offers' seven boxes under
  "More details (optional)" (docs/OPTIONAL.md R21), where the two gray rates sit too: they write nothing, and the ways to pay
  say "(our guess)" outside every fold (R9 #5). A part (`parts()`), open until a project is saved, then shut with the cost as
  its status ("2 we guessed" while both rates are ours). After "Compare" it stays open and the green line names the answer
  ("Saved. The cheapest way to pay: home-equity line.", R7, R17). "More on this" is `links()` ("Is our emergency fund
  enough?", "What is left on our mortgage?"). No hand-written `<details>` remain.
- Without a guess (another currency, outside the U.S., or a shell without `ctx.guess`) both boxes are empty with "Left empty,
  we count 6.5% a year." / "12% a year." and the page counts `DEFAULTS` as before.

## No account yet (batch ue, track e3, 2026-11-30; p3-purchase-empty-wrong)
With no account of cash you can use now (purchase/view.js `missingFor`: checking, savings or cash), the page names no
cheapest way (the "Cheapest way to pay" tile and its green mark wait: paying cash might be it), the top card says "Add your
accounts to see whether you could pay cash, and the cheapest way for you." ("bank accounts" when the plan holds others)
with one 44 px row "Add them ›" (Net worth), the cushion line "Usable cash is $0: not enough to pay cash" is not drawn,
and the cash way drops "There is not this much cash." No figure of compute changed.

## Edge cases
- No home: no line or refinance offered. No mortgage with a payment: no refinance. Not enough equity or cash: shown, not ranked.
- The averages are national; a local agent's view replaces them.

## Tests
`module.test.mjs`: the schedule and its present value, a level loan, value added (average and own), the family's four ways
and the ranking, the refinance by hand, cash with no home. C9: both rates from their tables (none in another currency),
invariance without previews, previews only in empty boxes and "(our guess)" only beside a previewed rate, and the page drawn:
gray figures, opening writes nothing, "Compare" with the boxes empty saves no figure and no guess (S11), a typed rate ends the
gray figure, no guesses for another country or without `ctx.guess`.

## Answer key
`tools/golden_property_goals` works 1,500 invented home projects (with and without a mortgage, itemizing or not, home debt
over the $750,000 limit, blank rates at the page's defaults) from 26 U.S.C. 163, IRS Publication 936 (2025), the CFPB
home-equity booklet and HUD Mortgagee Letter 2019-11, never from this code, by two exact derivations that agree on every
value; `tests/golden-property-goals.test.mjs` compares (rules: `tests/golden/property-goals/RULES.md`). It found four errors
here, all fixed on 2026-10-31: a cash-out refinance fitted by the line's 85% limit without its closing costs (now 80% of the
value, closing costs in); its tax effect was floored at 0 (a refinance that cuts the interest gives up some deduction); the
deductible interest had no $750,000 limit and counted closing costs rolled in; and a line that takes the home debt past the
limit did not cut the mortgage's own deduction while it runs (Pub. 936 Table 1). Left for the owner: a home owned outright
gets no refinance, and points, mortgage insurance premiums and the average-balance method are not modelled.

## Ideas / not yet
- Energy projects: tax credits (the residential clean energy credit) and the bills they save.

## Which return it reads (round 8, batch 1 follow-up)

**(a) This household's own tax year.** Home-loan interest is worth the household's marginal rate only if it itemizes. Source: the same function the Federal estimate uses, `known()` in `modules/taxes/federal/known.js` (through `taxView()`), so this page and that one quote one marginal rate, one AGI and one tax. `itemizes` and the rate are read from the Federal estimate's return (`taxView()` and `marginalRate()` on its inputs). A household with no income tax gets 0 back (the rate is not floored at 22%). A retiree in the Social Security band, or with the senior deduction, is valued at what a dollar of itemized deduction saves on the Federal estimate's return (the bracket rate: 12%, Pub. 915 worksheet; a deduction does not lower provisional income), not the 22.2 cents a dollar of income costs. Open question for the owner: should every itemizer be valued at what a deduction saves (IRC 68 makes it 35% at the top, not 37%)? That changes 178 keyed checks of the property-goals key, so the keyed top-rate value is kept.

## Round 8 follow-up: the top-rate rule is kept (Q2, decided 2026-11-07)
Itemized interest is still valued at the top rate for the property-goals answer key (tests/golden/property-goals). The retiree-in-the-Social-Security-band and no-income-tax cases use the Federal estimate's own cost of a deduction. The owner may change the key's rule later (it would change many keyed checks).

## Touch and input stress test (2026-11-11, claude-g)
- "What it will cost" is required (1 or more): Compare with it empty did nothing at all (x-2).

## Words (batch ue, track e3, 2026-11-30; p3-todays-dollars-two-meanings, p3-realestate-word)
"In today's dollars" is kept for prices taken out (Projection's "today's money"); here the figure counts what cash would have
earned, and says so: "about $4,357 more than cash, counting what cash earns" (and the note under: "That allows for the 6.1% a year your cash could earn meanwhile"). With no home: "Add your
home on Net worth (type: A home or land) ...", Net worth's own type name. No figure changed.

## The boxes first (batch uz, track z11, 2026-12-07; usability review p3-purchase-example, j57, j80)
- The empty hero reads "A home project" / "Most projects add less to a home's price than they cost; this page weighs that and
  the cheapest way to pay." / "Showing a $30,000 kitchen refresh (...) until you choose your own project below." (39 words; it
  was 52, first-view S19).
- While no cost is saved "The figures" is drawn right under the hero (docs/OPTIONAL.md R8) and the tiles card is titled "For
  the example" (R9); with a cost it has no title and "The figures" folds under the ways as before.
- A shut "How this is worked out" (`part`, kind "how", status "N% recovered") follows "Ways to pay": that some projects add
  more than they cost and the rest is the pleasure of living with them; "The value added is the cost times the share a
  project of this kind usually recovers (N% for <project>)."; and the line "Each way to pay is set against paying cash. That
  allows for the N% a year your cash could earn meanwhile, ..." moved there from under the ways. Opening it writes nothing.
- "More on this" rows name their pages ("Emergency fund", "Mortgage"; S17).
- Tests: `tests/uz-z11-whatif.test.mjs`; `module.test.mjs` C9 tests count the "how" part among the parts (shut).

