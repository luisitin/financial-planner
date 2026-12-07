import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("uq", "q1", "House down payment", "House down payment opens on its answer, with one home in the tiles", [
"  Additions only and compute() unchanged: goals/house/compute.js gains mostHome and pageWarnings; the view's heroWords builds the first card from compute's own figures. The owner's heading for someone who owns a home ('Your next home', 2026-11-26) and its sentence stand.",
"  A renter reads 'Your income supports a home of up to about $77,440'; with a price saved 'A $70,000 home would cost about $450 a month / It takes about $17,010 in cash to buy; at $300 a month you have it by June 2031.' The tiles show one home; the raw warning 'At 1614 a month this home is over ...' is not drawn; the page says 'Our guesses for now: the rate, property tax and insurance.' and never 'gray figure'; 'Make it a goal' and 'Change the goal' come with Undo. Words a test may pin: the tile's rate reads '6.5%' (was '6.50%'); the empty plan's 'Add your pay' card is a quiet row 'Add your income'.",
"  Left for later: with a plan the page is still a little over its kind's budget (166 words, 10 figures); the browser first-view check was not re-run for this page.",
])
m("uq", "q2", "Term vs permanent", "Term vs permanent asks five figures first, then answers", [
"  View only (compute.js untouched: seven other pages import it). Before any figure: one sentence, five boxes from the agent's illustration and the filled 'Compare' on the first screen at 390 px; three more boxes under 'More details (optional)'. After comparing: the headline is the answer ('Term and investing the rest comes out about $65,108 ahead after 20 years.'), the boxes wait in 'The figures', and the filled button is 'Change the figures'. 'More on this' rows are questions.",
"  Gone: the outlined buttons 'A policy you already have' and 'How much coverage' (now rows of 'More on this'). tests/first-view.known.json and qa/first-view.known.json: the page's counts went down or its line is gone.",
])
m("uq", "q3", "Glossary", "Glossary starts with search, your words short, topics in one row", [
"  compute.js, data/terms.js, data/lessons.js, forPlan() and search() are unchanged; the stored page digests stand (tests/uq-q3-words-back.mjs puts the old intro and order back before they are compared). Search comes first, then 'Words for your plan' with five chips and a shut row 'N more words', topics as one shut row 'Browse by topic · 6 topics', one outlined 'Back to top' at the foot of the list (nothing fixed to the screen), and 'More on this' with three questions.",
"  Left for later: the three 'More on this' rows carry the question alone, with no line under it (with one, the empty plan ran over its word count).",
])
m("uq", "q4", "Backups, Change log", "Backups and Change log say the pretend plan quietly, where it matters", [
"  View only. In the sandbox the amber box above the lists is gone; a quiet line sits where it matters: at the end of Backups' list ('You are trying things out on a pretend plan. These are copies of your real plan. Putting one back changes the pretend plan only.') and under the Change log's 'Your last 10 saves'. Empty lists say what comes next; Backups ends with 'More on this'. modules/system/help/where.js and the words shared with Help and Settings are unchanged.",
"  Not built (the owner's): own menu icons for the two pages. Left for later: in the sandbox the empty Change log still says 'Change something on any page, then come back', which there changes only the pretend plan.",
])
