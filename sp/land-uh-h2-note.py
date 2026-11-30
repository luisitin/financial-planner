import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-uh-note-common.py")).read(), ns)
ns["main"]("h2", "Three buckets says the answer", "Three buckets says its answer first", [
"  No figure moved: retirement/buckets' compute() is untouched; compute.js only gained answerOf() and SMALL_NEED, which read its output. What changed for a person: the",
"  page showed \"$0\" for cash, \"$0\" for bonds and ten rows of mostly \"$0\" under a headline that was not an answer. It now leads with a sentence in every state: for Pat and",
"  Lee, \"What comes in each year (Social Security, pensions, any pay) covers almost all your spending from 2030 to 2039, so you need almost nothing in cash or bonds: about",
"  $5,500 in all.\"; for the invented family, \"Keep about $133,200 in cash for 2055 and 2056 and $248,700 in bonds for 2057 to 2064, so a fall in stocks never makes you sell",
"  low; the other $851,800 can stay in stocks.\"; with nothing saved for retirement it says what to add first and draws no buckets. An empty bucket says \"none needed\". Only",
"  the years that need money are listed, inside \"How this is worked out\", with one line for the rest. The years in each bucket are the part \"Set my own numbers\".",
"  The page's counts in tests/first-view.known.json went down (290 words and 20 figures to 210 and 12). Left for later, mine: the top bar still says \"Bucket strategy\"",
"  above the page's own \"Three buckets\" (finding p7-titles-two-names: a page name, the owner's to choose)."])
