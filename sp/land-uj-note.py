import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
c2["main"]("uj", "j1", "Estimated payments", "Estimated payments says what to pay and by when first", [
"  One addition to compute and no figure moved: modules/taxes/estimated/compute.js now exports asksFirst(plan, d), the unchanged condition for the page's first question. Every other exported field is as it was.",
"  The first card is a headline and one sentence (what to pay and by when). The year's figures, the 90% rule and the four numbers are said once, in a shut part 'How this is worked out'. The payments card says 'You have paid $X so far.' once instead of under every quarter.",
"  Words another page's test may pin: the headline for a household on a paycheck is now 'About $X more tax to cover this year' (it was 'Raise your withholding: about $X more this year'). The button 'Work out the W-4 change' stays.",
"  Left for later: a household that is behind still has no filled button in its first view, as before.",
])
c2["main"]("uj", "j2", "Plan summary, Retirement report", "Plan summary, Retirement report and Tax report lead with the answer", [
"  One addition to compute and no figure moved: modules/reports/tax/compute.js adds thisYear.careMoves (Bracket explorer's own flag). modules/reports/report-kit.js and modules/retirement/needs.js are untouched.",
"  Each of the three reports opens with an answer card above the sheet: a headline, three or four short lines, then the one filled 'Print or save as PDF'. The sheet prints as before.",
"  Renamed gate buttons: Plan summary's 'People' is now 'Add who is in the plan'; the Tax report's 'Federal estimate' is now 'Add what comes in' and goes to Income.",
"  Left for later: the Tax report's headline says the figure twice when all of the tax is left to pay, and its one-line checklist is long; Statements and The year in review keep the print button first.",
])
