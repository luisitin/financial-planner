# b3 critic: the person on a phone

Worktree `$SP/uxb/ub/b3/wt` (10 commits on 43cb4f0) against the copy of 43cb4f0 at
`$SP/uxb/ua/base`. Both served with the browser kit (ports 9954 old, 9955 new), phone emulation, sandbox.
I did not read build.md. Nothing in the worktree was edited (`git status` clean at the end).

Evidence folder: `$SP/uxb/ub/b3/crit-person/` (scripts, text dumps `*.txt`, screenshots in `shots/`).

## Verdict

Your plan is plainly better to look at and to read: "What to do next" first, every row readable at 390 and 320 px,
no false "$6,530 in April" for partners, no "all on track" for an unfunded goal, no "make the plan you just saved".
It is not finished. The top item (partners' tax) is fixed on two pages only: three sibling pages still print one
April verdict for the two of them, and it is wrong when their paychecks are uneven (P1). Item 8 (show the figure on
our guesses) was done on Your plan alone, so Your plan now contradicts its own "What to do next", the Dashboard and
its own rounding rule (P4). The new retirement words are wrong for people who have already stopped work (P5) and
read "only if" where "only just" is meant (P6). Fix P1 to P8 before this lands.

## Who I was

Fourteen invented households, each built with the root's own code so old and new get the same plan:

| name | who |
|---|---|
| blank / justName | nothing yet / only a name (nearly empty) |
| samMidSetup, freelancer | stopped part way; spending missing |
| sam, samDebt, samDebtSaved, samGoal | one adult, card and car loan; with and without a saved debt plan; with an unfunded goal |
| renterDebt (Riley) | renter, $1,000 of a $14,500 emergency fund, nothing going in |
| family (Ana and Bo), demo | married, four goals |
| patLee, jordan, ruth, retiredCouple | the setup personas and the retired couple |
| alex, rivera, guessed | Get started walked with "we fill it in" (spending is our guess) |
| partners, partnersKid (Kim and Dee) | unmarried partners, $62,000 and $48,000, every pay named |
| partnersUnnamed | the same, one pay line "Household / joint" |
| partnersUneven | the same, pay-stub figures typed: Kim $302 a paycheck, Dee $38 |
| separateCouple, firstRmd, r8widow, morgan | retirees and others from qa/fixtures |

Sizes and looks used: 390 and 320 px, light and dark, Largest text (`?look=largest`), amounts hidden (`?look=hide`).

## Each item of the brief, old against new

| # | item | verdict | why, as a layperson |
|---|---|---|---|
| 1 | partners' tax (j2-F35) | better on Your plan and Federal estimate; not finished | Old: "you owe about $6,530 in April" and $2,960 left over. New: no joint bill, "About $5,260 ... for Kim and about $3,580 for Dee", left over $3,563 on every page. But Withholding check, Quick answers and Estimated payments still give one verdict for both (P1); the new sentence reads like two bills and gives no next step (P2); with a pay line in nobody's name the fix is a dead end (P3); the folds still show a return nobody files (P9). |
| 2 | a plan already saved | plainly better | Walked it: saved $100 extra on Pay off debts, came back. Old row 2 "Make a plan to pay off what you owe" (opens the guide again). New "Pay $500 a month on Credit cards and Car loan: debt-free by March 2029 / That is the $400 they ask for plus the $100 a month extra you chose." and it opens Pay off debts. |
| 3 | "Nothing urgent" over "Not worked out yet" | better | New: "3 answers below are waiting for your spending." with "Add your spending ›". Two warts: the lede above still says "Everything below is worked out already" (P12), and there are now two buttons for the same job (P13). "Nothing urgent" itself survives where it matters more (P8). |
| 4 | goal nobody pays into | better | "Emergency fund: $1,000 of $14,500; not started: no monthly amount yet." and, with a saved debt plan, "Paying off debt: done by March 2029." The Dashboard tile says the same. "Not started" beside money already saved jars (P14). |
| 5 | dots match the Dashboard | better for typed plans, new mismatch for guessed ones | Sam's "Your debts" is green with "(our guess)" (was grey). But Alex's "Your month" is now green on Your plan and grey on the Dashboard (P4), and the tag is on five of six rows, often twice in one row (P10). |
| 6 | order and layout | plainly better | "In short", then "What to do next", then "Right now". Title and figure share the first line, the sentence runs full width: no more eight-line sentence beside "$3,884 a month". "See our 1 guess". "Retirement" for one adult. Holds at 320 px and at Largest. Left undone or made worse: acts with amounts are not first (P16), the one-line help cuts real content (P7), the heading repeats its only row (P15). |
| 7 | "$3,884" beside "$58,000 a year" | better on Your plan; second half not done | Your plan says only "About $3,884 is left each month after tax, bills and saving." The page the row opens (Expenses) shows "$5,826 Per month" and "$3,884 Left over" with no sum a person can follow, and the Dashboard still pairs $3,884 with "About $58,000 a year builds up" (P16). |
| 8 | answer held back (j1-verdict-gate) | mixed | Alex's Your plan now says "about $604 left each month". The same screen's first "What to do next" row says "what is left each month is not known yet", and the done page, Dashboard and Next best action still hold it back (P4). |
| 9 | one left-over figure | same for typed plans, worse for guessed ones | Typed: $3,884 everywhere, and a saved debt extra is named once ("... and the $100 a month extra on Credit cards and Car loan"). Guessed: Your plan $604, everywhere else "about $600"; Rivera $1,964 against $1,960. In the old app both pages said $600 and $1,960 (P4). |
| 10 | goals "behind", retirement age | better for working households, wrong for retired ones | "The money lasts if Ana stops at 65 and Bo at 62" is a real gain. For a 72-year-old it says "if Ruth stops at 62" (P5); "It lasts, just if you both stop at 65" (P6). The goals sentence is long and its figure matches no other page (P11). |
| 11 | wording slips | better | "Ask if Bo's employer adds money when Bo saves for retirement" is plain. Its help line now repeats it (P7). |

## The screens judged whole

- First view: still simple. The eye lands on "In short" and the one filled button. One filled button on every state I opened; the bottom copy is outlined.
- Next step: obvious on Your plan. Not on the Federal estimate for partners: no button at all (P2, P3).
- Way back: every answer row opens its page with "‹ Your plan". The "Whose pay is whose" row opens Income without it (P3).
- Back: keeps the place on every row I tapped (scroll 433 before, 433 after; 940 and 940; 1,495 and 1,495). Reload lands 87 px higher, as it did before.
- Saves: "These sound fine" in "What we're counting on" confirms in view ("✓ Saved: you've looked over what we're counting on."), the part stays open, and it is still open after reload. Opening it writes nothing.
- Sideways scroll: none at 390 or 320, usual or Largest, any household.
- Tap sizes: every row, link and summary on Your plan and the Federal estimate is 44 px or taller.
- Dark and amounts hidden: both fine; every amount in the new sentences is masked.
- Checks I ran in the worktree: plan, federal, ub-b3, more, static-host, first-view, modules and wording tests (589 run, 0 fail), `npm run -s check` OK, leak guard OK.

## Findings

### b3-P1 (5) Partners still get one April verdict on three pages, and it is wrong when their paychecks are uneven
Steps: household `partnersUneven` (Kim $62,000, Dee $48,000, unmarried, each pay named; on Withholding check Kim's paycheck typed as $302, Dee's as $38). Open Withholding check, Quick answers, Estimated payments, then Your plan.
Evidence (new app):
- Withholding check: "Your withholding is about right. 2026: about $8,840 of federal tax; $8,840 withheld over the year. Within a few hundred dollars either way: nothing to change." (`shots/m-partnersUneven-taxes-withholding-new.png`)
- Quick answers: "About right: no big bill or refund ... About $8,840 of federal tax for 2026 (8.0% of your income); your paychecks take out about $8,840, from your pay stubs."
- Estimated payments: "No estimated payments needed ... You would owe less than $1,000 when you file".
- Your plan and Federal estimate, same household: "We cannot work out April for the two of you together yet."
- By the app's own figures Dee's return is $3,580 of tax against $988 taken out (38 x 26): about $2,590 to pay. Kim's is $5,260 against $7,852: about $2,590 back. Two returns; one's refund does not pay the other's bill.
- With one pay line in nobody's name (`partnersUnnamed`) the old false bill is untouched: Quick answers "Owe about $10,110 in April"; Withholding check "You would owe about $10,110 in April ... Ask for $5,055 more per paycheck on Kim's W-4" with a filled "Get a new W-4 form ›".
- Tax report: "Federal tax for 2026 comes to about $8,840 ... Filing separately, each return has its own brackets".
Fix: one rule for partners wherever the April answer is printed (withholding, quick, estimated, reports/tax, alerts). The plan already keeps each adult's paycheck figure (`taxes.withholding.self` / `.partner`), and the Withholding check already works each one out ("Kim about $202 a paycheck, Dee about $138"). So say each person's own answer ("Kim: about $2,590 back. Dee: about $2,590 to pay.") on every page, or the same "no April answer" sentence on every page. Never the sum.

### b3-P2 (3) The partners' answer reads like two bills and stops
Steps: `partners`, open Your plan, tap "This year's tax".
Evidence: Your plan row: "About $5,260 of federal tax for 2026 for Kim and about $3,580 for Dee. We cannot work out April for the two of you together yet." Federal estimate: heading "Each of you files your own tax return", the same sentence under it, then no button (old page: "Fix it in your paychecks"). Nothing says the paychecks already take about that much out, which the old page did say ("your paychecks take out about $8,840"). (`shots/taxes-federal-partners-new.png`, `shots/overview-plan-partners-new.png`)
- "for the two of you together" contradicts the heading above it: they do not file together, so nobody wants April "together".
- Your plan's row leaves out "Each of you files your own tax return", so the "cannot" has no reason.
- The page's biggest words are a rule, not an answer.
Fix: lead with the figures and what the paychecks do: "Kim: about $5,260 of federal tax for 2026; Kim's paychecks take out about $5,250. Dee: about $3,580; about $3,590 taken out. You each file your own return." If April stays unsaid: "We can't yet say what each of you owes or gets back in April." Give the page one action ("Check each paycheck ›").

### b3-P3 (3) "Say whose each pay is there." is a dead end
Steps: `partnersUnnamed`, Your plan, tap "This year's tax".
Evidence: Federal estimate says it twice, in the hero ("... Say whose each pay is there.") and in the notice under it ("... Say whose each pay is on the Income page."). The only links on the page are "‹ Your plan" and "More on this"; none opens Income, and there is no filled button (`shots/taxes-federal-partnersUnnamed-new.png`). On Your plan the fix is under "Not counted yet" as a 32-word bold line: "Whose pay is whose: each of you files your own tax return, and until each pay names one of you the leftover figure works out one return for both, so it reads low". It opens Income with no "‹ Your plan" (href `#/cashflow/income`), and Income does not say which line is the problem ("Dee's pay ... · Household").
I did follow it: Edit Dee's pay, Whose: Dee, Save ("Changes saved: Dee's pay ..." in view), and Your plan then shows the two-return answer. The path works once found.
Fix: one sentence and one filled button on the Federal estimate, "Say whose pay is whose ›", to `#/cashflow/income?from=plan`. Shorter row: "Say whose pay is whose: until then your tax is worked out as one return, so the left-over reads low."

### b3-P4 (3) On our guesses, Your plan now disagrees with itself and with the Dashboard
Steps: `alex` (Get started with spending left to us). Open Your plan, then the Dashboard, the done page and Next best action.
Evidence (new):
- Your plan, one screen: "In short: about $604 left each month ..."; first "What to do next" row "Type what you really spend: All $3,000 a month of your spending is our guesses for now, so what is left each month is not known yet."; row "Your month (our guess)", green dot (`shots/v-alex-new-0.png`, `shots/v-alex-new-1.png`).
- The row repeats itself: "About $604 a month. About $604 is left each month after tax, bills and saving, by our guesses of your spending. It stays above $0 even at the ends of those guesses." No figure sits beside the title, because "About $604 a month" is longer than the 14 characters allowed there.
- Dashboard: grey dot, "Depends on your spending. With our spending guesses, about $600 spare". Done page: "Depends on your spending ... about $600 spare". Next best action: "about $600 spare".
- `rivera`: Your plan "about $1,964 spare", Dashboard "about $1,960 spare". Old app: $600 and $1,960 on both pages.
So item 8 landed on one page, and there it breaks item 5 (same colour as the Dashboard) and item 9 (one rounding).
Fix: decide "the answer holds across our guesses" once, in setup's `standing()`, so the Dashboard, the done page, Next best action and Your plan read the same flag, colour and figure. When it holds, drop "is not known yet" from the move. Value "$604 a month" with "About" in the sentence only. Plainer: "Even if you spend a good deal more than we guessed, some is still left."

### b3-P5 (3) "if Ruth stops at 62" for a woman of 72
Steps: `retiredCouple` (Ruth born 1954, stopped at 62; Sam born 1957, stops at 70; entered on People, not through Get started). Open Your plan.
Evidence: "Your retirement: The money lasts if Ruth stops at 62 and Sam at 70." (`shots/v-retired-new-1.png`). Also `r8widow` (74, no pay): "In short: the money lasts if you stop at 74." `firstRmd` (73, no pay, no age on file): "It lasts, just if you stop at 65 (our guess)."
Fix: in `stopWords`, leave out anyone whose age is at or past their stop age, or who has no pay; name only those still to stop ("if Sam stops at 70"); nobody left, no clause.

### b3-P6 (3) "It lasts, just if you both stop at 65" reads as "only if"
Steps: `guessed` (Ana and Bo, Ohio), Your plan.
Evidence: row "It lasts, just if you both stop at 65 (our guess). You plan to spend $49,200 a year ..." (`shots/overview-plan-guessed-new.txt`). "In short" on the same page has it right: "the money only just lasts if you both stop at 65". Same on `firstRmd` and two more fixtures. Also `morgan`: "Runs out at 65 if you stop at 65 (our guess). At $38,160 a year plus health insurance the money runs out at age 65 ..." says the age twice.
Fix: the row uses the "In short" words: "The money only just lasts if you both stop at 65".

### b3-P7 (3) The one-line help under a move cuts at the first full stop and loses the point
Steps: `separateCouple`, Your plan, "What to do next".
Evidence:
- "Take this year's required withdrawals / Al: take at least $16,260 from Al's IRA (worked out from today's balance) by December 31." Bea's $16,260, in the old row, is gone (`shots/overview-plan-separateCouple-new.txt`). A dated act the law requires, for two people, now names one.
- `rivera`: "Get life insurance on Sam and Jo / If Sam died this year, Jo, Child 1 and Child 2 would be about $140,000 short." Jo's $53,000 is gone.
- Every match row repeats its title: "Ask if your employers add money when you save for retirement / Money an employer adds when you save for retirement." The useful half ("put in at least enough to get every dollar of it") is cut.
- `jordan`: the first sentence is still 50 words ("If Jordan died in 2037, Child 1 and Child 2 would need about $338,000, in that year's dollars, the most in any year; if Jordan died today ...").
Fix: a short written line per move in compute (`brief`), not a cut in the view. Two people: both amounts. Match: "If they do, put in enough to get every dollar of it."

### b3-P8 (3) "Nothing urgent. Keep going as you are." is now second on the page, above a past-due tax payment
Steps: `retiredCouple`, Your plan.
Evidence: "In short: about $1,655 left to pay in estimates for 2026 ..." then the card "What to do next / Nothing urgent. Keep going as you are." (`shots/v-retired-new-0.png`). Further down: "This year's tax ... $1,241 of it is past due", amber dot; and "Your October check-in is ready". The sentence is old; the move to the top put it where the eye lands.
Fix: with no move, name the worst amber or red row and link it ("Pay your estimated tax: $1,241 is past due ›"); say "Nothing urgent" only when no row is amber or red.

### b3-P9 (3) Inside the partners' Federal estimate, figures and words of a return nobody files
Steps: `partnersKid`, Federal estimate, open every fold.
Evidence: "3 more numbers": "$77,800 Taxable income, after $32,200 of deductions" and "Single, $110,000 of income. That is 6.0% of it overall". "Itemized deductions": "the standard deduction ($32,200 for you)". "How this is worked out": "Two returns. Filing separately, each of you files your own return. The tax above is the two added up." then Income $110,000, Standard deduction −$32,200, Federal tax $6,640. No summed tax is "above" any more, and "filing separately" is the married term.
Fix: for partners show the two returns side by side and drop the added-up column, or head it "The two returns added up, for your household budget only". Say "your own returns", never "Single, $110,000".

### b3-P10 (2) "(our guess)" everywhere, often twice in a row, once on an age the person accepted
Evidence: `alex`: five of six rows carry the tag (`shots/v-alex-new-1.png`). `rivera`: "Your retirement (our guess) / The money lasts if you both stop at 65 (our guess). ... Partly our guesses of your spending." Three mentions in one row. "What you own, minus what you owe (our guess) / ... Partly our guesses." `patLee`: Get started showed "Stop working at − 65 +" and they tapped Continue; Your plan calls 65 "(our guess)". (The page the row opens does offer "Change the age ›", so it can be made theirs; the tag is the odd part.)
Fix: tag the title only when the sentence does not already say it. For the age, keep what Get started showed and the person accepted, or say "(the usual age)".

### b3-P11 (2) The goals sentence: three figures for one need, and still "behind"
Steps: `family`, Your plan, tap "Your goals".
Evidence: Your plan "4 goals: put $1,670 of the $3,884 you have left toward the 3 behind and they reach their amounts on time; 1 starts in December 2026." (grey dot). Dashboard tile "3 goals behind (they need about $1,664 more a month)". Goals page "$3,287 Needed each month, you are putting in $950", each goal marked "behind". $1,670 is on no other page.
Fix: "Your 3 goals with dates need about $1,664 more a month between them. Your $3,884 left over covers it: Goals shows each one's amount."

### b3-P12 (2) "Everything below is worked out already" above "3 answers below are waiting"
Evidence: `samMidSetup`, `justName`, `freelancer`, `firstRmd` (`shots/w4-samMidSetup-new-top.png`).
Fix: with gaps, "What we can work out so far is below; the next steps fill in the rest."

### b3-P13 (2) Two buttons for the same job, different words, different pages
Evidence: `samMidSetup`, first screen: filled "Continue your plan: Enter what goes out ›" opens Expenses; outlined "Add your spending ›", 100 px below, opens Get started question 6.
Fix: one destination and one phrase.

### b3-P14 (2) "Not started" beside money already saved
Evidence: `morgan` "Emergency fund: $11,500 of $14,000; not started: no monthly amount yet."; `alex` "$2,900 of $6,400; not started".
Fix: "nothing going in each month yet".

### b3-P15 (2) A card whose heading repeats its only row
Evidence: "This year's tax" over one row "This year's tax (our guess)"; "Retirement" over "Your retirement" (`shots/v-partners-320dark-new-0.png`).
Fix: one-row group: no group heading, or put the row with its neighbour.

### b3-P16 (2) Asked for and not done
- Item 6, "real-life acts with amounts first": order unchanged. `partners`: 1 "Ask if your employers ...", 2 "Check your retirement step by step", 3 "Get life insurance on Dee ... about $17,000 short".
- Item 7, "the sum a person can follow on the page the row opens": Expenses shows $5,826 a month and $3,884 left over, no pay or tax. The Dashboard still pairs "$3,884" with "About $58,000 a year builds up ...".

### b3-P17 (2) Needs attention still tells partners to change their filing status
Evidence: `partners`, Dashboard "3 things to look at", then "People: something to check. Two adults but the tax filing status is Single. Change it if you file together." The same note was taken off the Federal estimate for partners in this build; here it stays and counts toward the Dashboard's number.
Fix: the same `partners` test in alerts.

### b3-P18 (1) Small things
- Answer rows: the title starts at 53 px, the sentence under it at 55 px.
- "What we're counting on" was an h2 (17 px, weight 650) and is now a span (15 px, weight 600): smaller than every other card heading on the page and no longer in the heading outline (measured: the page's h2 list skips it).
- "not checked yet" / "checked" can read as "the app has not checked"; "not looked over yet" / "looked over" says who.
- At 320 px with Largest text the fold's title wraps to four lines beside "not checked yet" (`shots/v-family-320L-new-2.png`).
