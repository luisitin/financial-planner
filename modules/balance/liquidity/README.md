# Liquidity and runway  (`balance/liquidity`)

**Status:** usable (phase 2)
**Purpose:** Shows how many months of expenses you can cover, if your emergency fund is enough and what is liquid today, within a week, or locked up.

## Inputs
Plan sections read (`needs`): `accounts` (types from `balance/net-worth` `ACCOUNT_TYPES`), `expenses` (through `cashflow/expenses` compute), `assumptions.emergencyMonths`.
`compute(plan, { today })`: `today` is passed through to the expenses compute (active items).

## Outputs
`now`, `week`, `later` (asset totals per tier), `accounts[]` (assets only, with `tier`, `tierLabel`, `typeLabel`, largest first), `expenses` (`{ monthly, essentialMonthly }` or null), `runwayMonths`, `fullRunwayMonths`, `targetMonths`, `target`, `gap`, `fundedShare`, `status` (`ok` / `warn` / `bad` / `unknown`), `warnings[]`.

## Formulas
- Tiers (`TIERS`): now = cash, checking, savings; week = brokerage, crypto; later = everything else that is an asset. Liabilities are ignored here; balances are absolute values.
- Runway months = usable-today cash / must-pay expenses per month. Full runway = usable cash / all expenses per month.
- Target = `emergencyMonths` x must-pay expenses per month. Gap = max(0, target - usable cash). Funded share = min(1, usable cash / target).
- Status: ok at 100% of target, warn from 50%, bad below; unknown when there is no target (no expenses, or none marked must-pay).

## The next move (2026-11-02)
When Next best action's next step is the starter fund ("Keep one month of bills in cash") or the full fund, the page shows
that move right under the fund card (which stays first, months as the headline: DESIGN_LOG 2026-09-15, round 13, Finding 2;
the first version put the move above it), because the Dashboard's button sends people here: how much more cash (the step's `gap`), where to keep it,
and when the money left over each month after tax, bills and saving (Next best action's `spare`) gets there (the step's
`doneDate`). Under it are balance boxes for the cash accounts (cash, checking, savings) that no goal saves in: money put in
an account a goal claims counts for that goal (F-020), not the cushion. Saving them works as Update my balances does
(`saveAll` from balance/update: each balance dated today, today's totals on Net worth's history), and the confirmation says
whether the move is done and names the next one from the Dashboard's own list (overview/setup `standing().moves[0]`).
When a goal that reads as an emergency fund (the words goals/emergency-fund looks for, or the 🛟 icon) saves in a cash
account and is not yet counted as the cushion, the card offers the same opt-in as goals/emergency-fund ("This goal is my
emergency fund", `goals[].isEmergencyFund`); nothing changes until it is tapped, so F-034's owner decision stays open.
The page's last link goes to Update my balances (all balances on one screen) instead of Net worth.

## Edge cases
No accounts: empty state with links. Accounts but no expenses: tiers shown, a note asks for expenses. No must-pay expenses: target 0, status unknown, a note explains. Negative balances typed by mistake count as positive.

## Tests
`module.test.mjs`: tier sums and ordering, liabilities excluded, runway and target arithmetic, status thresholds, no-must-pay case.

## Enough for now (round 4, 2026-11-02)
When next-best-action's `cushionLater` is set, the fund card's pill reads "enough for now" (amber), the bar is amber instead of red, the sentence says costly debt comes first and when the plan builds the full months, with an outlined "Open my payoff plan" button. The usual "thin" verdict is unchanged when there is no costly debt, or under one month in cash.

## Tax not yet paid (round 4, 2026-11-02)
Usable today = cash, checking and savings - what goals claim (`earmarked`) - `taxOwed`, this year's federal tax on what is already earned and not yet paid (Estimated payments' `taxOwedNow`; 0 unless the household pays its tax itself), never more than the cash left. The tile says "$X more is this year's tax, not paid yet" and the fund card says the amount is left out of the cushion, with the next payment linked to Estimated payments. Before, a freelancer with $16,900 in the bank read "5 months covered" while about $6,500 of it was owed in tax.

## Ideas / not yet
- Count available credit (cards' limits minus balances) as a separate "backstop" line.
- Daily cash forecast (phase 4 `cashflow/forecast`) to show the lowest balance in the next 90 days.

## Must-pay bills that are mostly our guesses (smart guesses C3, 2026-11-06)
`waits` = Expenses' `guessedEssentialShare` >= 0.5 and `guessedShare` = that share, only when the plan holds guesses
(spec 8.1). The months the cash covers are still worked out; Alerts and the Dashboard say them "by our guesses" instead
of "thin". Plans without guesses get neither key. Test: `module.test.mjs` "C3 waits".
The view (after the C3 UX review, item 3): while `waits`, the fund card says "About 8.8 months, by our guesses of your
must-pay bills" (whole months, one decimal under 2, the owner's rule for this page), with no pill, a calm bar and no "could work harder elsewhere": "Type
your bills on Expenses › and we'll tell you whether you have more than you need." The tiles and the move card say "by our
guesses" too, with the target and the amounts to $100 ($15,660 -> $15,700), as Next best action and Get started's cushion
say them.

## Plain words on the first screen (path part 3, 2026-11-06)
"Must-pay bills" is "the bills you have to pay" everywhere on the page; the target note links "Change how many months" (the Assumptions page)
and Expenses at 44 px; "Months of must-pay bills" is "Months of bills covered". While the bills are our guesses the months read
"None yet" (no usable cash), "Under 1 month", or "About N months", never "About 0 months". No figure changed.

## Wording follow-up (2026-11-07, claude-b lane B)
- The note under the next-move card for a goal that looks like the emergency fund names the accounts, not the goal, so it reads right for any goal name, "Emergency fund" included: "The money in Ally savings is kept for your "Emergency fund" goal, so it is not counted in the months above. Is that goal your emergency fund? Then count it here too." Its button is "Yes, count it as my emergency fund" (it no longer repeats the goal's name).
- Review round 2: a goal with no name reads "one of your goals (it has no name)", never `your "" goal`; the question is "If you keep that money for emergencies, count it here too." with "If not, leave it as it is." after the button (one answer for any goal name).
- Verify (2026-11-07): three or more accounts are listed as the other pages list names, with no comma before "and" ("Ally savings, Chase checking and Cash jar").

## Links that open the form they promise (2026-11-11, claude-g)
Its "Add ..." / "Update this balance" button opens Net worth with that form open and a way back (`?add=`, `?edit=`, `?back=`; see balance/net-worth README). DP-3, B4.

- "Yes, count it as my emergency fund": the green line carries Undo and is brought into view (x-4). "Change how many months"
  opens `#/system/assumptions?show=emergencyMonths` (x-2; Assumptions, claude-d's, is asked on the workboard to read it).
- Months just short of the target show one decimal rounded down ("2.9", never "3" beside "$914 to go"), as core/words.js
  `monthsNear` does (j-first-family x-2, asked by claude-f).

## Plain words (plain-words pass C10, 2026-11-13; SPEC 13.1)
- The tiers: "Investments you could sell" with "the money is yours within a week of selling" (was "Sellable within a week" with
  "brokerage, crypto: sell, then wait a day or two for the cash to arrive"); "Money you can't easily touch" with "retirement,
  college and health accounts, your home and car, and the like" (was "Locked up or costly to tap" with "retirement accounts,
  HSA, 529, property, vehicles, insurance cash value"). "Usable today" is kept. The tile under the fund card has the tier's name.
  The tiers' kinds and sums are as before.
- The account rows name the kind as Net worth does (`typeName`: "Investments outside retirement", "Roth (tax-free later)", "A
  home or land"). `accounts[].typeLabel` and `tierLabel` in the figures are the kept label and the tier's name (Explain reads them).
- Months near the target are core/words.js `monthsNear`'s, as Your plan and Get started say them: just over the target now has
  one decimal too ("6.3 months" beside "the plan aims for 6. About $300 above the target"; it read "6 months"). Just short, under
  2 months and every other case read as before. The figure itself is the same.
- For the tester: qa/households/run.mjs reads the tile as "$X\nSellable within a week"; it now reads "$X\nInvestments you could
  sell".
- Tests: "C10: the tiers say what they hold ..." and "C10: the page shows the plain tiers and kinds ...".


## The guess that decides the cushion (smart guesses C8, stage 2, 2026-11-14; spec 8.2; tests `tests/guess-verdicts.test.mjs`)
- `params.ranges` (`true`, or the registry, so a measured spread may be printed): `range` = overview/guesses `ranges.js`
  `measure` of `runwayMonths` with our guesses of the cash accounts' balances, the must-pay bills (together) and the debt
  payments at their middle-half ends (`cushionKeep`, `cushionRange`); the verdict is the page's own (the target covered,
  half of it, less). Absent without `params.ranges` or a guess that can move.
- The page (worked out once per change of the plan), one case each:
  - the bills typed, the range crossing the target: the card waits as for guessed bills (grey bar, "About 1.4 months",
    "by our guesses; target: 3 months", no pill), "Your checking balance is our guess for now, so whether your cash covers 3
    months isn't known yet. Type it and we'll tell you how much more you need.", the range when every spread in it is
    measured ("Between 0.4 and 4 months, depending on your checking balance (our guess)."; two guesses or more, each at its
    own end and added up, so wider than a middle half: "It could be from 0.6 to 7.6 months, depending on your checking balance
    and your savings balance (our guesses)."), and the outlined "Type your
    checking balance ›" (to Our guesses for you, where its box is);
  - the bills mostly ours (stage 1): as before, plus "Your checking balance is our guess too, and it decides it most. Type
    your checking balance ›" when a balance, not a bill, decides it;
  - a measured range on one side of the target: said under the months, the verdict kept.
- `waits` keeps its stage-1 meaning: the page waits on its own crossing range in the view, and Next best action's cushion
  steps, Get started's done screen, Your plan and the Dashboard read stage 1 and word it as "by our guesses of your bills".

## Set aside for goals (batch ue, p3-months-disagree, 2026-11-26)
In the "Usable today" list, a cash account a goal saves in (not the emergency-fund goal) sits under its own line,
"$11,500 more is set aside for goals (not counted)" (`asideWords`, `setAsideIds` in view.js): the figure is compute's
`earmarked`, the words are Net worth's cash line's, so the two pages say one figure from one function. No figure changes.

## First view (batch ue, p3-liq-first-view, 2026-11-26)
The fund card: "0.9 months covered", its pill and bar, one sentence (covers ... of the bills you have to pay; the plan aims
for N; $X more in savings gets you there), then "Months to aim for:" chips 3 / 6 / 12 / Type my own (`choice()`, writing
`assumptions.emergencyMonths`, the field Assumptions writes; a green line "Aiming for 3 months now." with Undo, "Back to 6
months, as before."), and "Choose which bills you have to pay". "Enough for now" (costly debt first) uses the plain pill and
a muted bar. The tiles keep only what is new (Usable today, After one-time costs, Investments you could sell); the tier
lists are one part "Where the money is" (kind item). The move card's paragraph drops the "(after tax, bills and saving)"
aside. Figures unchanged; first view 310 words / 18 figures -> 196 / 7.

## One cash figure said one way; the goal question first (batch uz, track z3, 2026-11-26; p3-cash-figures-differ, p3-liquidity-first, j93)
- `ifCounted(plan, params, goalId) -> { now, runwayMonths, status, added }` (new export, pure): `compute()` of a
  `structuredClone` of the plan with that one goal's `isEmergencyFund` set true. `added = compute(plan).earmarked -
  compute(copy).earmarked`, the money the goal was claiming (not `now - now`, which also moves when this year's tax binds:
  `taxOwed = min(owedNow, nowAll - earmarked)`). A goal id that is not in the plan gives the plan's own answer with `added = 0`.
  `compute()`'s output is unchanged.
- The goal question ("The money in Ally savings is kept for your "Emergency fund" goal, so it is not counted here. Counting it,
  your cash would cover 3 months.") moved from the move card into the first card, in the same grey notice, before the chips;
  it shows whenever money is set aside and the cushion is not covered. The months are `ifCounted().runwayMonths` said by
  `monthsNear`; the pill keeps `compute().status` (the plan's own figures; the person has not said otherwise). "If not, leave
  it as it is." is gone: no answer writes nothing. The goal's amount is not repeated in the notice: the tile under the card
  says it ("$11,500 more is set aside for goals"), and the first view's figure count may only go down.
- The "Usable today" tile's line ends with `"<nowAll> in all"` when `nowAll` differs from `now`, so the parts add up to every
  cash, checking and savings account, the Balance sheet's total: `nowAll = now + earmarked + taxOwed` (family: 4,200 + 11,500
  = 15,700). Net worth's cash line says the same clauses (balance/net-worth `cashLine`).
- "More on this" at the foot: one row, "What if I lost my job?" (Stress tests). Never goals/emergency-fund (same title) and
  never Net worth (the muted line already links it).
- Empty page: "Add your accounts and your expenses, and this page says how many months of bills your cash would cover."
- The move card's "keep $568 of it" reads "keep that much of it": the amount is said once, at the start of the sentence.
- Tests: `tests/uz-z3-cash-one-figure.test.mjs` (every invariance plan: both pages' figure is `compute().now`, the clauses are
  `earmarked`, `taxOwed`, `nowAll`), this module's tests.
