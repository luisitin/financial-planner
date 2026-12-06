import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("uk", "k2", "Long-term care, Disability, Estate tax", "Long-term care, Disability and Estate tax lead with the answer", [
"  Additions to compute and no figure moved: each page's compute.js gains a pure answerOf, built from that compute's own output.",
"  Each page opens with a headline that is the household's answer, a line per adult and one filled button. The statistics, cost tables and law sit in shut parts drawn by core/ui/more.js; the four hand-written folds are gone ('How the tax is worked out' is now 'How this is worked out').",
"  Words a test may pin: Long-term care's title 'Care in later life' is gone (the headline is the verdict, or 'Could your savings pay for care?' while there is none; tests/sweep-x3 pins that now). Disability's outlined 'Add a disability policy' inside each earner's detail is now the one filled button at the top. The three pages left tests/first-view.known.json.",
"  Left for later: on Estate tax the sentence under the two tiles sits close against them on a phone.",
])
m("uk", "k3", "Tax lots and harvesting", "Tax lots shows the answer, one list, and lots only where they matter", [
"  Additions to compute and no figure moved: compute() returns exactly what it did. New exports: headline, pageState, cashRows, heldWords, sharesText, needLots, washTripped, SHELTERED, WASH_SHORT, WASH_FULL.",
"  The filled button follows what is missing: 'Add the lots for <fund>', else 'See which to sell' (losses), 'What to sell first for cash' (only gains) or 'See your holdings' (no taxable account). 'Accounts with no tax on selling' is a plain card.",
"  Left for later: the page's name still wraps in the top bar (a name is the owner's to change).",
])
m("uk", "k5", "Help, Settings", "Help opens on the questions; Settings lists the pages this device shows", [
"  Additions and no meaning changed: modules/system/help/compute.js gains stepsToShow(plan), debtAccounts() and NONE_WHY (startSteps() and compute() are as they were). Settings gains a pure topicPages(mods, groupId, { shown, enabled }).",
"  Help: the first card is one line, the shared sentence on where the plan is kept and the 'Find a page' box; then 'Questions people ask' (a tap opens the answer in place); then one shut row 'Every page, by topic'; first steps last, numbered, and a step with nothing to do (no debts) is neither ticked nor counted.",
"  Gone from Help: the 'How this app works' box, the 14 open topic cards and the heading 'Start here: N of 7 done'. Settings' Pages part lists only the pages this device can show, on or off, so 'N of M on' matches Help's count.",
"  Left for later: Help on an empty plan is 184 words (the budget is 100; recorded at 190, down from 310).",
])
m("uk", "k6", "Federal estimate", "Federal estimate asks before it says overdue", [
"  No compute.js changed and no figure moved: view.js imports asksFirst from modules/taxes/estimated/compute.js and ASK from its view. answerFor gains a 'more' field and ASK_LEDE is a new export.",
"  While the page does not know whether tax was taken out, it asks the same question as Estimated payments instead of saying an amount is overdue, with no filled button until the answer; 'Plan the estimated payments' comes back after it.",
"  Changed: the outlined 'Add income on the Income page' of the empty state is now the quiet link 'Or add all your income on the Income page'.",
"  Left for later: Withholding check is named by the same finding and was not changed.",
])
m("ul", "l1", "Pensions", "Pensions says whether a pension is counted once or twice", [
"  Additions to compute and no figure moved: modules/retirement/pensions/compute.js imports incomePensions from projection/compute.js (the rule is not repeated). compute() also returns offers and twice, each item has standsFor; new exports projectionPeople, incomeCount, savedLine, twiceLine. What the projection counts is unchanged.",
"  A pension typed on Income gets a 'Fill in <name>'s pension' button here; after a save the green line says whether it stands in for the Income one or is counted beside it.",
"  Left for later: with no birth date in the plan the 'Fill in' button does not show; the green and amber lines together are long at 320 px.",
])
m("ul", "l2", "Chance the money lasts and two more", "Chance the money lasts, If history repeated and How much to take out put the answer before the note", [
"  Additions only and no figure moved: modules/retirement/ss-notice.js gains ssLine, ssLineWords and SS_LINE_TONES; ssNotice and its words are unchanged.",
"  The missing Social Security is a row under the answer on the three pages, amber only where the answer could still get better; each page's own button is the filled one again. On How much to take out the big figure is named as the most the plan can pay, not a target.",
"  Left for later: after Undo on 'won't get it' the row is replaced by the green line until the next draw. 'Use this one' keeps its words (the owner's choice of 2026-09-16).",
])
m("ul", "l3", "What matters most", "What matters most names its big figure", [
"  One addition to compute and no figure moved: whether the first two rows tie is worked out in compute (within the page's own smallest move).",
"  The big figure has the name Will the money last? gives it; 'a limit, not a target' shows only when it is above the plan; the cases where the money runs out are amber warnings with their words unchanged; the bars say 'less' and 'more' at their ends.",
"  Left for later: Goal seek's 'What you can spend' does not use the new name yet; the bars' end labels are about 8 px at 320 px wide.",
])
m("ul", "l4", "If something happens to us, Export", "If something happens to us never says ready while parts are empty; Export offers only what downloads", [
"  Additions to compute and no figure moved: modules/reports/if-something-happens/compute.js gains readyOf(d) and nextOf(d). headlineOf keeps its name and drops 'Ready to print' until all five parts are filled.",
"  A partly filled packet prints through an outlined 'Print what is filled in so far'. On an empty plan Export's JSON download sits inside the shut part, so the first view has one filled button.",
"  Words a test may pin: 'Ready to print: N of 5' and the filled 'Print the packet' on a partly filled packet.",
"  Left for later: the opening line says 'Start with who to call' when another part is already filled.",
])
m("ul", "l5", "Fees, Risk", "Fees leads with what lower-cost funds could keep; Risk opens on one figure and one sentence", [
"  Additions to compute and no figure moved: fees compute.js gains sentenceOf, keepsMore, notOnFile and cheapDrops (headlineOf keeps its name with new words; ledeOf is word for word, now under 'How this is worked out'). Risk's view.js gains heroSentence.",
"  Fees: the headline is what could be kept ('Lower-cost funds could keep you about $X more', naming an advisor's or trading fee the comparison drops), 'Your fees are already low' when switching keeps $1,000 or less, and 'Your investments cost almost nothing to hold' only at $0. The four tiles are gone.",
"  Left for later: with an advisor's fee the funds-only saving has no figure of its own; the counts for investments/risk in tests/first-view.known.json can go down.",
])
m("ul", "l6", "Withdrawal order", "Withdrawal order gives one answer that agrees with itself", [
"  Additions only and no figure moved: heroWords and flatWords are as they were; the page draws through a new answerWords.",
"  On a flat tax rate the headline never calls an order best and the filled button is 'Work out tax at the real rates' (the 'Use ... with the real tax rates' button stays, outlined). Orders within $500 of each other read as a tie: no row tinted, no 'best' pill. What the page takes as given is one quiet part.",
"  Left for later: at the real rates, already on the best order, the page has no filled button (nothing is left to do there).",
])
