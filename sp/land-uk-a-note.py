import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
c2["main"]("uk", "k1", "Assumptions", "Assumptions opens with what the plan assumes, in one sentence", [
"  Three additions to compute and no figure moved: modules/system/assumptions/compute.js now exports pctPlain, afterPricesWords and assumptionsSentence. No default, stored field or save behaviour changed.",
"  The two tiles and the old opening line are gone. The first card is one sentence from the plan's own numbers ('The plan takes prices to rise 3% a year and stocks to grow 7%. ...'). The review notice stays, as the owner chose, now one sentence with an outlined 'Open all the numbers' that saves nothing.",
"  Defaults read like the boxes: 'Default: 3%', not '3.0%'. The part titles 'All the numbers', 'Health costs rise' and 'Where these numbers come from' are unchanged.",
"  Left for later: with prices set to rise 0% the sentence still says 'After rising prices'.",
])
c2["main"]("uk", "k4", "Capital gains", "Capital gains says the new tax beside the sale after a save", [
"  No compute.js changed and no figure moved: view.js only (new exports taxWords, saleWords, savedLine).",
"  After Add, Save or Remove the green line sits under the sale it names and says what the year's sales now add in tax, the headline's own figure. Each line has one Undo and still starts 'Sale added.' or 'Sale saved.'.",
"  The first card is the headline and about 25 words. The rates paragraph and its notes moved into a shut part 'How this is worked out' (it was 'How the rates work'). The page's counts in tests/first-view.known.json went down.",
"  Left for later: after a save the headline itself can be above the screen; the shared scroll rule in core/place.js was not touched.",
])
