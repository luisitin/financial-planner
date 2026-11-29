# Module catalog: every page, existing and planned

Status: **usable** (works), **stub** (exists, minimal), **planned** (placeholder page). Phase: the build
phase from `core/phases.js` / `ROADMAP.md` in which the page gets built.
Keys are `group/id`; the folder is `modules/<group>/<id>/`. Adding a page means adding a row
here (`npm run check` insists). "Seeds" points at `docs/RESOURCES.md` / `vendor/`.

When starting a planned page, copy `modules/_template`, then read the seed project first.

## overview
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `overview/dashboard` | Dashboard | usable | 0 | Welcomes you with start-here actions, the setup steps still to do and, in the build view only, a look at what is coming next. | - |
| `overview/pages` | All pages | usable | 0 | Lets you search every page in the app and see which ones work today and which build phase the rest belong to. | - |
| `overview/plan` | Your plan | usable | 10 | Your whole plan on one page: each answer in one plain sentence, which figures are our guesses, and what to do next. | GOV.UK "check your answers" page; Plan summary |
| `overview/start` | Get started | usable | 10 | Start your plan with a few easy questions, or pick one answer or one goal, then follow it step by step. | Material self-select, GOV.UK start pages |
| `overview/setup` | Set up my plan | usable | 10 | A few friendly questions, one per screen, that put your household, pay, accounts, debts, spending and goals in the plan, then show where you stand and your first three moves. | Monarch, Copilot and YNAB onboarding; TurboTax interview |
| `overview/guesses` | Our guesses for you | usable | 10 | The figures the plan guessed for you, the ones that matter most first. Type the real ones when you have them. | BLS Consumer Expenditure Surveys, Fed SCF 2025 and G.19, FHFA NMDB, Census ACS and CPS, Vanguard How America Saves (industry), KFF (industry); est/design SPEC |
| `overview/quick` | Quick answers | usable | 10 | Questions you can answer in a minute with your own numbers, with nothing to set up first. | NerdWallet, Vanguard tools hubs; FIRECalc (Will my savings last?) |
| `overview/guide` | Step by step | usable | 10 | Short guides that take you through the pages for one goal, in order, and remember where you stopped. | GOV.UK task list, NN/g wizards |
| `overview/alerts` | Needs attention | usable | 2 | One list of what needs your attention, worst first, each opening the page where it is fixed. | Firefly III bills/rules |
| `overview/next-best-action` | What to do with spare money | usable | 9 | Tells you what to do with your next spare dollar, following the well-known order: employer match, high-interest debt, emergency fund, retirement, then the rest. | r/pf wiki, Bogleheads |
| `overview/benchmarks` | How am I doing? | usable | 9 | Your net worth against families of your age, your retirement savings against the usual guideline for your age, and the rules of thumb for saving, cash, housing and debt. | Fed SCF 2025, Fidelity |
| `overview/health-score` | Plan health score | usable | 9 | Your whole plan as one score from 0 to 100: cash cushion, saving, debt, retirement, protection, goals and how complete it is, with where the missing points are. | - |
| `overview/timeline` | Life timeline | usable | 9 | Every moment from today to the end of your plan that changes your money: retiring, Social Security, Medicare, the last mortgage payment, children growing up, and whether the savings last. | - |
| `overview/monthly-review` | Monthly check-in | usable | 9 | Walks you through the month in ten minutes: fresh balances, the bank files, spending against the budget, the change in net worth, goals and what needs attention, then marks it done with a note. | - |

## household
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `household/people` | People | usable | 2 | You, your partner and anyone who depends on you, with the ages the whole plan is built on. | - |
| `household/life-events` | Life events | usable | 10 | Guides you through marriage, a baby, a job change, a move, an inheritance or divorce and proposes the plan changes each brings. | - |
| `household/documents` | Document vault index | usable | 10 | Keeps track of where your will, insurance policies, deeds and tax returns are kept (the locations, not the files themselves). | - |
| `household/contacts` | Contacts | usable | 10 | Lists your advisor, accountant, attorney and insurers, plus the last four digits of each account number. | - |
| `household/calendar` | Money calendar | usable | 10 | Puts your bills, paydays, tax deadlines, open enrollment, required minimum distribution dates and policy renewals on one calendar. | - |
| `household/kids-money` | Children's money | usable | 10 | Each child's allowance, their own money, and what it could grow to by 18. | Greenlight-type allowance apps (map U10); IRS Topic 553 |

## balance
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `balance/net-worth` | Net worth | usable | 0 | Shows your accounts and totals, how liquid they are, which tax bucket each sits in and your net worth history. Once a plan kept by "Save today's totals" is six months old, one quiet row says whether savings are ahead of it or behind (gap #35). Your own labels on an account ("kids", "retirement"), and chips to list only one label with its subtotal (gap next-60 #44). | Maybe |
| `balance/update` | Update my balances | usable | 10 | Every account on one screen: type today's balances, save once, and each is dated today with today's net worth saved. | Monarch, Empower manual accounts |
| `balance/accounts` | Account detail | usable | 3 | Shows each account's balance history, what goes in and out of it, whether its last statement was checked, and your notes on it. | Actual |
| `balance/liquidity` | Emergency fund | usable | 2 | How many months of bills your cash covers, and whether your emergency fund is big enough. | - |
| `balance/assets` | Asset register | usable | 10 | Lists your home, cars and belongings with what you paid, what each is worth now and which policy covers it. | - |
| `balance/liabilities` | Debts | usable | 2 | Every loan and card with its rate and payment: what interest costs you and when each one is gone. | - |
| `balance/projection` | Net worth projection | usable | 5 | Net worth in the years ahead: savings growing and spent in retirement, the home's value, debts paid down, in today's money. | TPAW |
| `balance/statement` | Balance sheet | usable | 9 | Everything you own and owe on one printable page, by how fast it turns into cash and by owner, with the ratios. | - |

## cashflow
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `cashflow/income` | Income | usable | 2 | Every source of money coming in, on a monthly footing whatever the pay schedule. | - |
| `cashflow/expenses` | Expenses | usable | 2 | Your regular spending by category, split into what you must pay and what could be cut. | - |
| `cashflow/income-statement` | Income statement | usable | 3 | What came in, what went out and what you kept, month by month, from your real transactions. | Firefly reports |
| `cashflow/budget` | Budget | usable | 4 | An envelope for each kind of spending: what is spent so far this month, what is left, and whether the pace is right; once this month's bank lines are in, how much is safe to spend this week. | Actual loot-core; PocketGuard "In My Pocket", Simplifi's spending plan (safe to spend) |
| `cashflow/budget-percent` | Budget (50/30/20) | usable | 4 | Splits what you take home after tax into needs, wants and savings, against the 50/30/20 rule or your own split. | - |
| `cashflow/shared-costs` | Sharing costs as a couple | usable | 4 | How two people who share costs split them: by what each takes home, half each or your own split, and what each keeps for themselves. | National Bank of Canada "Sharing expenses as a couple" (2023); Splitwise help "Split by %" |
| `cashflow/recurring` | Bills and regular payments | usable | 4 | The payments that come back every week, month or year, when the next one is due, and which look missed. | Actual schedules |
| `cashflow/forecast` | Cash-flow forecast | usable | 4 | Where your everyday cash is heading over the next three months, day by day, and whether a shortfall is coming. | Actual |
| `cashflow/sinking-funds` | Irregular expenses | usable | 4 | Yearly and one-time costs turned into a monthly amount to set aside so the money is there when the bill lands. | - |
| `cashflow/paycheck` | Paycheck | usable | 4 | Follows your paycheck from pay to take-home: what comes out before tax, the taxes withheld, Social Security and Medicare, and what your employer adds. | taxes/* |
| `cashflow/subscriptions` | Subscriptions | usable | 4 | Every charge that renews by itself, what it costs you a year, and the ones to question. | - |
| `cashflow/spending` | Where the money goes | usable | 3 | Spending by category and payee for a month, against the month before and over a year, and what you watch. | Simplifi watchlists, Copilot Money trends (references only) |
| `cashflow/statement` | Cash-flow statement | usable | 4 | A year of your money the way a business reports it: living, investing and debts, adding up to what is left in cash. | - |

## transactions
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `transactions/ledger` | Ledger | usable | 3 | Every transaction in one list you can filter, search and correct. | Tabulator, Actual |
| `transactions/import` | Import | usable | 3 | Bring in the file your bank or card lets you download (CSV, or the Quicken or QuickBooks file); columns are worked out, duplicates skipped, rules applied, the bank's balance offered. | Papa Parse, core/ofx.js (own OFX/QFX/QBO reader), own QIF and CAMT.053 readers (qif.js, camt.js), Actual importers |
| `transactions/rules` | Rules | usable | 3 | The rules that file transactions for you: when the description contains this, give it that category. | Actual rules |
| `transactions/categorize` | Categorize | usable | 3 | File the transactions that have no category yet, one payee at a time, with suggestions. | ai/* |
| `transactions/statements` | Statement reader | usable | 3 | No bank file? Give the plan the statement itself, as a PDF or a picture; the PC reads the rows for you to check. | pdf.js |
| `transactions/reconcile` | Check a statement | usable | 3 | Compares a statement's ending balance with your transactions and helps you find what explains any gap. | - |
| `transactions/transfers` | Transfers | usable | 3 | Link money moved between your own accounts so it is not counted as spending or income. | Actual |
| `transactions/categories` | Categories | usable | 3 | The categories transactions are filed under: rename, hide, or add your own. | - |
| `transactions/duplicates` | Duplicates | usable | 3 | Find lines that were imported twice and remove the copy. | - |
| `transactions/connect` | Bank connections | planned | 3 | Connects your bank accounts through SimpleFIN so transactions sync automatically through the server on your PC. | SimpleFIN |

## debt
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `debt/payoff` | Pay off debts | usable | 4 | One plan for every loan and card: the same money each month, highest rate or smallest balance first, and the date each one is gone. | core/math amortization; Undebt.it debt snowflakes (one-time payments) and progress against the schedule (against your plan), design only |
| `debt/mortgage` | Mortgage | usable | 4 | Your mortgage's schedule, and what extra payments, paying every two weeks or a recast would save. | - |
| `debt/refinance` | Refinance | usable | 4 | Whether a refinance offer pays: the new payment, when the closing costs are earned back, and the interest either way. | - |
| `debt/student-loans` | Student loans | usable | 4 | Your federal student loans under each way to repay them: the payment, how long, what is forgiven and what each costs on your own income. | OBBBA 2025 (RAP) |
| `debt/credit-cards` | Credit cards | usable | 4 | How much of your card limits you use, what paying the minimum really costs, and whether a balance transfer helps. | - |
| `debt/ratios` | What lenders see | usable | 4 | Debt-to-income, housing and card-use ratios with the lines lenders draw, so you know what an application looks like. | - |
| `debt/credit-score` | Your credit score | usable | 4 | Keep the score you saw and when, what it means on its scale, the one thing that would lift it most, and how to freeze your credit or fix a mistake on your report. | myFICO, FTC, CFPB, 15 U.S.C. 1681i (facts only) |
| `debt/consolidation` | Consolidation | usable | 4 | Your high-rate debts rolled into one: a personal loan, a 0% balance-transfer card or a home-equity line against paying as now. | - |

## goals
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `goals/goals` | Goals | usable | 2 | What you are saving for, by when, and what to put aside each month to get there. | Firefly piggy banks |
| `goals/emergency-fund` | Emergency fund | usable | 2 | How big your emergency fund should be for your household, how far along it is, when it is full and where to keep it. | - |
| `goals/house` | House down payment | usable | 4 | How much home your income supports, what it costs a month, the cash you need on the day and when you will have it. | lenders' 28/36 |
| `goals/education` | Education (529) | usable | 4 | College for each child: what it would cost when they get there, the monthly saving that covers it, and how much today's saving covers. | College Board 2025 |
| `goals/vehicle` | Vehicle | usable | 4 | Your next car paid in cash or financed: the saving a month for cash, the loan for the rest, and the 20/4/10 rule. | - |
| `goals/travel` | Travel and events | usable | 4 | Trips, a wedding and other big days priced from their parts, with what to put aside each month to pay in cash. | - |
| `goals/charitable` | Giving | usable | 4 | What your giving saves in tax and really costs, and how to give the same for less: bunching, shares that have grown, gifts from an IRA. | IRC 170(p), 408(d)(8) |
| `goals/prioritizer` | Goal prioritizer | usable | 4 | The money left each month shared across your goals by priority and date: which arrive on time and how late the rest would be. | - |

## retirement
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `retirement/projection` | Will the money last? | usable | 5 | Your plan run year by year to the end: what you have, add, receive and spend, and whether the money lasts. | TPAW |
| `retirement/contributions` | Retirement contributions | usable | 5 | What goes into 401(k)s, IRAs, Roths and HSAs each year, with the employer match and this year's limits. | - |
| `retirement/social-security` | Social Security | usable | 5 | Your benefit from your ssa.gov earnings record or your statement, and what claiming at each age pays. | ssa.tools, Open Social Security |
| `retirement/claiming` | When to start Social Security | usable | 5 | The ages to start Social Security that pay the most over your lives, for a couple or for one, with what the one left keeps, the chance of living each year and how much later years count. | Open Social Security (reference only), SSA POMS |
| `retirement/pensions` | Pensions | usable | 5 | Your pension: what it pays and what inflation does to it, a lump sum against monthly payments, and the survivor option, with your own life expectancy. | - |
| `retirement/annuities` | Annuities | usable | 5 | An annuity quote against your plan: the return it pays like over your likely lifetime, what bonds paying the same would cost, and what buying it does to your plan. | - |
| `retirement/cash-flow` | Year by year | usable | 5 | Every year of the plan in one table: ages, what comes in, what goes out, what is taken from where, what is left. | Bogleheads RPM; a year changed from its row, saved as a one-year thing that will happen (gap list next 60, item 32) |
| `retirement/withdrawal-strategy` | How much to take out | usable | 5 | Four ways of deciding what to withdraw each year, compared on your numbers and through the worst stretch of history. | FI Calc |
| `retirement/withdrawal-order` | Withdrawal order | usable | 6 | Which account to draw from first (taxable, pre-tax or Roth) and what each order costs in lifetime tax and spending. | Owl |
| `retirement/roth-conversions` | Roth conversions | usable | 6 | Fills a bracket with Roth conversions in the years before required withdrawals and shows what that does to lifetime tax and spending. | Owl, RPM |
| `retirement/rmd` | Required withdrawals | usable | 5 | When the tax rules make you take money out of pre-tax accounts, and how big those withdrawals look. | IRS Pub 590-B |
| `retirement/monte-carlo` | Chance the money lasts | usable | 5 | The plan run thousands of times with returns drawn at random: the share of runs where the money lasts, and the range; how careful the spending that lasts is (3 in 4, 9 in 10, 19 in 20 or your own) and your own lines for strong and fair (gap #17). | core/math/montecarlo, TPAW; Fidelity's 75/90% confidence, T. Rowe Price's 80-95% zone |
| `retirement/historical` | If history repeated | usable | 5 | Your plan replayed from every start year since 1928 with the real returns and inflation of those years. | cFIREsim, Shiller |
| `retirement/sequence-risk` | Order of returns | usable | 5 | Why bad years early in retirement hurt most: the same years of returns in three orders, on your plan. | - |
| `retirement/healthcare` | Healthcare before 65 | usable | 5 | Health cover between retiring and Medicare: the marketplace credit on your plan's own income, what is left to pay, and the cliff where the credit stops. | Rev. Proc. 2025-25 |
| `retirement/medicare` | Medicare and IRMAA | usable | 5 | When to sign up for Medicare, what it costs over retirement, and the income surcharge (IRMAA) year by year from your plan's own income. | CMS 2026 |
| `retirement/longevity` | How long to plan for | usable | 5 | The chance of reaching each age, for each of you and for at least one of a couple, and the age the plan should run to. | SSA life table |
| `retirement/fire` | Financial independence | usable | 5 | The pot that could pay for your life without a paycheck, how far you are, and the years to get there at your pace. | FI Calc |
| `retirement/buckets` | Bucket strategy | usable | 5 | Cash, bond and stock buckets sized in years of your plan's own withdrawals, and the stock share they leave against your plan's. | - |
| `retirement/early-access` | Money before 59½ | usable | 5 | What taking money out of a 401(k) or IRA early costs in your plan, and three ways around the extra tax. | IRC 72(t), IRS Notice 2022-6 |

## investments
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `investments/holdings` | Holdings | usable | 7 | What you hold in each investment account, what it is worth and what you paid; type it in or import the brokerage's positions file. Your own labels on a holding ("kids"), and chips to list only one label with its worth (gap next-60 #44). | Ghostfolio, Maybe |
| `investments/allocation` | Allocation | usable | 7 | Your mix by asset class across every account against the mix you aim for, and how far each class has drifted. | Ghostfolio |
| `investments/rebalance` | Rebalance | usable | 7 | The trades that bring your mix back to its target: new money first, then sells where they cost no tax and buys with the cash freed. | - |
| `investments/fees` | Fees | usable | 7 | What your funds and any advisor charge each year and what that costs over a lifetime. | - |
| `investments/performance` | Performance | usable | 7 | Your true return from the balance points you save: what the investments earned and what you earned, against the plan and an index mix. | Portfolio Performance |
| `investments/dividends` | Dividends | usable | 7 | The dividends and interest your holdings pay each year, by fund and by account, and what they cover of your spending. One quiet row, "Month by month", opens to this month and the next eleven as a small calendar with each month's amount, what came in by your transactions, and the yield on what you paid beside the yield on today's value (gap next-60 #8). | Ghostfolio |
| `investments/asset-location` | Asset location | usable | 7 | Which investments belong in which kind of account to keep the yearly tax bill down, the drag today, and the swaps that fix it. | Bogleheads wiki |
| `investments/glide-path` | Stocks by age | usable | 7 | How much of your money should be in stocks at each age: the plan's path, the rules of thumb, and where you stand today. | TPAW |
| `investments/risk` | Risk | usable | 7 | How rough the ride of your mix is: the worst year and deepest fall history has dealt a mix like yours, in your own dollars. | Simba data |
| `investments/backtest` | Backtest | usable | 7 | Any stocks-and-bonds mix run through the years since 1871, side by side with another: growth, the worst years, the deepest fall. | Simba, Shiller |
| `investments/tax-lots` | Tax lots and harvesting | usable | 7 | The gain or loss on each lot you hold, the losses worth harvesting in taxable accounts, and the order to sell in when you need cash. | - |
| `investments/employer-stock` | Employer stock | usable | 7 | How much of your wealth rides on the company you work for, when its grants vest and the tax they bring, and how to bring the stake down. | career/equity |
| `investments/crypto` | Crypto | usable | 7 | Your crypto and the funds that hold it: value against what you paid, the share of net worth, how far it could fall, and the tax if sold. | - |
| `investments/limits` | Contribution limits | usable | 7 | This year's limits for 401(k)s, IRAs, HSAs, FSAs and 529 gifts against what is going in, the room left, the Roth income check and the deadlines. | - |

## taxes
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `taxes/federal` | Federal estimate | usable | 6 | This year's federal income tax from what the plan knows and what you type: the bill or refund, your effective and marginal rates. | UsTaxes, PolicyEngine |
| `taxes/state` | State | usable | 6 | This year's state income tax: from last year's return, your state's flat rate or your own; what it saves on the federal return, and the same income in other states. | PolicyEngine (facts only) |
| `taxes/withholding` | Withholding check | usable | 6 | Whether your paychecks are taking out enough federal tax: the refund or bill in April, and the W-4 change that fixes it. | - |
| `taxes/capital-gains` | Capital gains | usable | 6 | Tax on what you sell this year: short against long, the 0/15/20% bands, the loss allowance, and how much gain still fits at 0%. | - |
| `taxes/brackets` | Bracket explorer | usable | 6 | Which bracket your next dollar lands in, how much room is left before the next rate, and what a raise, bonus or conversion would really cost. | - |
| `taxes/estimated` | Estimated payments | usable | 6 | Quarterly estimated payments: the safe-harbour amount, what is due each quarter and when, and where you stand today. | - |
| `taxes/self-employment` | Self-employment | usable | 6 | What a business adds in tax, what each extra $100 keeps, the retirement room and the quarterly payments. | IRC 1401, 199A |
| `taxes/projection` | Tax, year by year | usable | 6 | Federal tax in every year of the retirement plan through the real brackets: the totals, the worst years, and how the flat setting compares; the state's income tax in those years where the app has its rules (gap #40: California, New York, Illinois, Georgia, North Carolina, New Jersey, Virginia, the no-tax states); the long-term gains each year could take at 0% (gap next-60 #25). | Owl |
| `taxes/filing-status` | Filing status compare | usable | 6 | Which way to file: a couple jointly or separately, a single parent as head of household, with this year's federal tax each way. | IRS Pub 501 |
| `taxes/documents` | Tax documents checklist | usable | 6 | The forms to gather for your tax return, worked out from your plan, when each arrives, and a tick as each comes. | - |
| `taxes/hsa-fsa` | HSA and FSA | usable | 6 | The health savings account: its limit, the room left, the tax it saves, what it grows into, and receipts to pay yourself back later; and the FSA use-it-or-lose-it deadline. | - |

## insurance
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `insurance/policies` | Policies | usable | 8 | Every policy on one list: what it pays, what it costs a year, whom it covers, when it ends or renews, and what deserves a second look. | - |
| `insurance/life-needs` | Life insurance needs | usable | 8 | How much life insurance each of you needs, from your own plan and by the two usual rules of thumb, against the coverage you have. | SSA survivors, family maximum, earnings test |
| `insurance/term-vs-permanent` | Term vs permanent | usable | 8 | Whole life against buying term and investing the difference, with the illustration's own numbers: which is ahead, and the return that decides it. | - |
| `insurance/cash-value` | Cash-value model | usable | 8 | A whole or universal life policy you own, as an investment: what it has really earned, what cashing in leaves after tax, and whether to keep it. | IRC 72(e) |
| `insurance/disability` | Disability | usable | 8 | If you could not work: what your disability insurance would pay against your pay, whether the bills would still get paid, and whether your cash lasts until the money starts. | IRS Pub 525, SSA 05-10029 |
| `insurance/health` | Health plan compare | usable | 8 | The health plans you can choose from, on what each really costs a year: premiums plus your share of the bills, less HSA money and tax savings, in a quiet, usual and bad year. | Rev. Proc. 2025-19 |
| `insurance/ltc` | Long-term care | usable | 8 | The odds you will need care in later life, what it costs, and whether your plan could pay for it or a policy would help. | CareScout 2024 medians, ACL odds |
| `insurance/property` | Auto, home, umbrella | usable | 8 | Whether your home, car and umbrella insurance is enough for what you own: the cost to rebuild, the liability limits against your net worth, and the deductibles against your cash. | 11 USC 522(n), III umbrella costs |

## estate
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `estate/documents` | Estate documents | usable | 8 | Your will, powers of attorney and health papers: which are signed, where they are kept, and which to look at again. | - |
| `estate/will-worksheet` | Choices to take to a lawyer | usable | 8 | Write down who would raise the children, who carries out your wishes and who gets what, then print one sheet to take to a lawyer. | gap #14; no legal advice |
| `estate/beneficiaries` | Beneficiary audit | usable | 8 | Who is named on every retirement account, life policy and payable-on-death account, and what to fix: no one named, no backup, a child named directly. | ERISA spousal rule |
| `estate/legacy` | Legacy goals | usable | 8 | What you want to leave and to whom, the amount your plan should keep for it, and what would get it there. | TPAW legacy |
| `estate/estate-tax` | Estate tax | usable | 8 | Whether your estate could owe federal or state estate tax, at each death for a couple and at the end of the plan, and how much of the exemption is left. | IRC 2001, 2010, 2056 |
| `estate/gifting` | Gifting | usable | 8 | Gifts within the yearly tax-free amount, what needs a gift tax return, and front-loading a 529 college plan with five years of gifts at once. | IRC 2001(c), 2503, 529(c) |
| `estate/inheritance` | Expected inheritance | usable | 8 | An inheritance you might receive, as a what-if beside your plan: what it would change if it came, and if it came smaller or later. | scenarios/* |
| `estate/digital` | Digital assets | usable | 8 | Your email, password manager, photos and crypto: who could get into each if something happened to you. Never the passwords themselves. | - |

## property
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `property/home` | Home | usable | 10 | Your home: what it is worth and what you own of it, what it costs a year to keep, what selling would leave, and value and equity ahead. | - |
| `property/rent-vs-buy` | Rent vs buy | usable | 10 | Renting against buying the same home: who comes out ahead after the years you stay, the year buying pulls ahead, and the rent at which they are even. | - |
| `property/rental` | Rental analysis | usable | 10 | What a rental really earns: rent less empty months and costs, the loan and tax, the checks a lender makes, and what it adds to your wealth. | - |
| `property/vehicles` | Vehicles | usable | 10 | What each car really costs a year and per mile, and keeping it against buying new or leasing over the same years. | - |
| `property/purchase` | Big purchase planner | usable | 10 | Any big purchase: save up by the date you want it, finance it now or pay cash, and which goals would give way. | - |
| `property/renovation` | Renovation | usable | 10 | A home project against what it adds to the home's value, and the cheapest way to pay: cash, a home-equity line, a cash-out refinance or a loan. | - |

## career
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `career/salary` | Salary and raises | usable | 10 | Maps out how your salary could grow with raises and promotions, shown in today's dollars. | - |
| `career/equity` | Equity compensation | usable | 10 | Tracks your employer stock plans: vesting and purchase schedules, the taxes they trigger and how concentrated you are. | - |
| `career/side-income` | Side income | usable | 10 | Models irregular income from gigs, freelance work and a small business so your plan can count on it sensibly. | - |
| `career/business` | Small business | usable | 10 | Tracks your small business's profit and loss, what you pay yourself and your self-employed retirement plans. | taxes/self-employment |
| `career/offer-compare` | Job offer compare | usable | 10 | Compares job offers on total compensation, including benefits and equity, not just salary. | - |
| `career/benefits` | Work benefits | usable | 10 | Helps you choose at open enrollment: your 401(k) percentage, health savings account, employer stock plan and insurance picks. | - |
| `career/human-capital` | Human capital | usable | 10 | What all the pay you are still going to earn is worth today, against your savings over the years, and what it means for insurance and investing. | - |

## scenarios
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `scenarios/compare` | Scenario compare | usable | 8 | Copies of your plan with a few things changed, side by side: does the money last, the chance it lasts, what you could spend. | - |
| `scenarios/stress-tests` | Stress tests | usable | 9 | Your plan run through a crash the year you retire, a decade of high prices, a job loss, an illness, losing a partner and a long life: which ones it survives and what would fix the rest. | Damodaran history |
| `scenarios/advisor-plan` | Advisor's plan | usable | 8 | Your advisor's assumptions and fee run through the same engine as your plan: which assumption makes the difference, and what the fee costs. | - |
| `scenarios/goal-seek` | Goal seek | usable | 9 | Set the goal and see what each change would need: what you can spend, when to retire, what to save, when to claim Social Security. | gap #21 (2026-11-13): "N more ages", one line per retirement age from today's age or 55 to 70 (runs out at / lasts to · could spend), built when opened; simple-first parts (Set my own numbers, N more changes, How this is worked out); gap next-60 #31 (2026-11-15): first inside "N more ages", "When will your savings reach a figure?" (chips: one rule of thumb, "25 years of spending" (Financial independence's figure, else 25 times spending), round figures; answered at once for the lowest one reached), the year and age the plan's savings reach it, what stopping work then would do, and an outlined "Use age N" (asked first, with Undo) |
| `scenarios/sensitivity` | What matters most | usable | 9 | Which of your numbers matter most: returns, inflation, when you retire, how much you save, Social Security, each nudged down and up, ranked by how much it moves the answer. | 2025 Trustees Report |

## reports
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `reports/plan-summary` | Plan summary | usable | 9 | Gives you a printable overview in the style of an advisor's plan: where you stand, goals, protection and next steps. | - |
| `reports/statements` | Financial statements | usable | 9 | Bundles your balance sheet, income statement and cash-flow statement into one printable pack. | - |
| `reports/retirement` | Retirement report | usable | 9 | Pulls your retirement projections, Social Security, withdrawal plan and chance of success into one report. | - |
| `reports/tax` | Tax report | usable | 9 | Reports your tax picture for this year alongside the multi-year projection. | - |
| `reports/annual-review` | Annual review pack | usable | 9 | The year in one pack: net worth from start to end, the money in and out, where it went, the months you reviewed and their notes, the goals, and what next year holds. | - |
| `reports/export` | Export | usable | 9 | Any table in the app as a file a spreadsheet opens: accounts, transactions, income, expenses, debts, goals, holdings, the retirement plan and tax year by year, the life timeline. | - |
| `reports/if-something-happens` | If something happens to us | usable | 10 | One packet your family can use if something happens to you: who to call, where the papers are, the accounts and who gets them, online accounts, bills that pay themselves, final wishes and the first steps. | Letter of instruction (Estate documents); CFPB surviving-spouse booklet; USA.gov "Agencies to notify when someone dies" |

## ai
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `ai/assistant` | Ask the plan | usable | 0 | Lets you chat with an AI assistant that has a summary of your plan in front of it; a change it suggests is worked out by the app and made only when you tap Apply (gap #39). | Maybe assistant |
| `ai/explain` | Explain a page | usable | 10 | Pick a page and the AI helper explains its numbers in plain words, with people's names hidden before anything is sent (a button on every page: proposed for the shell). | - |
| `ai/categorizer` | Categorizer | usable | 3 | Categorizes transactions in bulk with the AI, shows how confident it is about each and gives you a list to review before anything is filed. | - |
| `ai/reader` | Document reader | usable | 8 | Paste a pay stub, a statement, a Social Security statement, an advisor's plan, a W-2, a 1099 or last year's tax return: the figures it holds and what each would change, accepted one by one. | pdf.js; W-2, 1099 and Form 1040 read by box and line words (gap #23, forms.js) |
| `ai/critic` | Plan critic | usable | 10 | Asks the AI to list the gaps and risks it sees in your plan, each linked to the page where you can fix it. | - |
| `ai/glossary` | Glossary | usable | 10 | Explains every money word used in the app in plain words, with an example and the pages that use it, and lets you search for any of them. | - |
| `ai/notes` | Voice notes | usable | 10 | Say or type a note and the app turns it into entries for you to check: money spent or received, a reminder, an account balance, a debt or a note. | - |

## system
| key | title | status | phase | purpose | seeds |
|---|---|---|---|---|---|
| `system/settings` | Settings | usable | 0 | Manages your connections, AI settings, which pages are switched on, data import and export, and the basics of your plan. | - |
| `system/docs` | Docs | usable | 0 | Lets you read every project document (plan, catalog, agent notes, vendor map and more) inside the app on your phone. | - |
| `system/assumptions` | Assumptions | usable | 2 | The ten numbers behind every projection: inflation, growth, retirement age, how long the money must last. | Damodaran, Shiller |
| `system/backups` | Backups | usable | 10 | Earlier copies your PC keeps of your plan: see what changed since one and put it back if something went wrong. | - |
| `system/audit` | Change log | usable | 10 | Shows what changed in your plan at each save, and when, from the copies your PC keeps (which device made a change: once the plan records it). | - |
| `system/devices` | Devices | planned | 1 | Manages the devices allowed into the app: name each one, revoke access or limit a device to read-only viewing. | - |
| `system/diagnostics` | Diagnostics | usable | 10 | Checks on one page that your plan holds together (links to people, accounts and goals that are gone, dates that are not dates, rates typed as whole numbers), with a fix where one is safe; that every page can work out its numbers; and whether the PC and the AI helper answer. | - |
| `system/help` | Help | usable | 10 | How the app works, the first steps and which are done, every page with what it is for, and the questions people ask. | - |
| `system/methods` | How we work out the answers | usable | 10 | How each kind of answer is worked out, in plain words, with its sources and the day each was read. | the module READMEs' own sources |
