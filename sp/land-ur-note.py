import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("ur", "r1", "Estimated payments, Tax report, Assumptions", "Estimated payments gets its filled step; the Tax report says its figure once; Assumptions says flat prices as flat", [
"  No compute() output changed (system/assumptions: only assumptionsSentence's words at a flat 0%). Estimated payments: a household that pays its own quarters and is behind or has a payment due gets 'Pay on irs.gov' in the first card (it opens the tax office's payments page in a new tab and writes nothing; filled unless 'Save payments' is the filled button on that screen). Tax report: when all of the tax is still to pay the head reads 'About $1,839 of federal tax for 2026, all of it left to pay at filing' in place of saying the figure twice. Assumptions at 0% prices: 'The plan takes prices to stay the same each year ... With prices flat, stocks gain about 7% a year'.",
"  Left for later: Estimated payments says '$0 behind: pay it now' when typed payments fall a few cents short of what is due.",
])
m("ur", "r2", "Policies, Auto, home, umbrella and Holdings", "Auto, home, umbrella's links open the right form on Policies; Holdings fits 320 px", [
"  One addition to compute: insurance/policies/compute.js gains addKindOf(query). Policies reads ?add=<kind> once per arrival (the visit's route object, as ?type=spending on Will the money last? does): the add form opens on that kind, a redraw after Save or Cancel keeps it shut, a second tap on the link opens it again; ?edit wins when both are there; an unknown kind is ignored. Auto, home, umbrella's links carry the kind ('Add the car policy' opens Policies on 'Car') and its fold says 'deductible blank' when only a deductible is empty.",
"  Holdings: the kind pills wrap inside their column at 320 px; a holding with no price reads 'No price yet' in place of '$0', one with no kind 'kind not known'.",
"  Left for later: opened from a link, Policies shows the hero's filled button and the form's (as ?edit already did); ?edit=<id> still opens once per policy id, not once per arrival.",
])
m("ur", "r3", "Gifting, Expected inheritance, Healthcare before 65", "Gifting, Expected inheritance and Healthcare before 65: ways on as questions, one answer card", [
"  No compute.js changed. Gifting and Healthcare before 65 draw 'More on this' through links() as questions with the page's name under each (Healthcare leaves out the row its hero's filled button already leads to); Gifting leaves the 'From' box out on a plan with no people; Expected inheritance's list comes right after 'If it comes'; Healthcare's total tile reads 'In all, until Medicare' so it agrees with the yearly figure in the sentence, and its 'Premium and rules' fold is drawn by the shared helper (same title, status, boxes and Save).",
"  Left for later (tester): a qa/households checklist may still name the tile 'Coverage until 65 costs'. The guide's label map still calls Medicare and IRMAA 'Medicare at 65'.",
])
