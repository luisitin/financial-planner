import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
c2["main"]("ui", "i3", "Backtest opens", "Backtest opens on one sentence and the chart", [
"  No compute.js changed and no figure moved: words and layout of modules/investments/backtest only. What changed for a person, with the invented family: the page opened",
"  on a bare \"$39.9 million\", a six-line paragraph of statistics and 14 chips before any chart. It now opens with one sentence that says what was put in and for how long:",
"  \"With your plan's mix, $10,000 put in once in 1928 grew to $39.9 million over the 98 years to 2025; in its worst year, 1931, it lost 31%.\", a small line (\"In each year's",
"  dollars, before rising prices. The past shows what markets did, not what they will do.\"), then the chart, then three figures (growth a year on average, the deepest fall",
"  with its years, what 60 / 40 ended at). The first mix's chips stay in sight; the second mix, the start year and today's dollars are one shut part, \"More ways to compare\",",
"  which says when a choice differs from the usual one. The statistics moved under \"9 more numbers\". A plan with no mix of its own is told so and gets one link, \"Set the",
"  mix you aim for\". Every chip works as before and nothing writes to the plan. The page's counts in tests/first-view.known.json went down (220 words and 17 figures to 180",
"  and 12). The page's name is unchanged (the reviewer's \"What the past would have done\" is the owner's to choose). Left for later, mine: the headline is in each year's",
"  dollars; a today's-dollars figure there would need a new output of compute."])
