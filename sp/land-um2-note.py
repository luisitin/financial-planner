import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("um", "m1", "Goals", "Goals opens with the answer in one sentence", [
"  One addition to compute and no figure moved: modules/goals/goals/compute.js gains a pure goalsAnswer(d, gb, { money, date, startWords, dueNow }); the gap is the Dashboard's own (goalsBehind 'need' in overview/alerts), passed in, so no new sum.",
"  With goals on file the page opens on one sentence ('You are about $X a month short of what 3 of your 4 goals need to be on time.'), how to close the gap, and a link that names Goal prioritizer. Each row is the name, its pills on their own line, then two short lines. Every owner's choice stands (the folded form, 'needs $X a month; you put in $Y', the name in the warning opens its form).",
"  Words a test may pin: the tiles 'Goals N / none reached yet' and 'Needed each month' are gone; 'Saved so far' shows only once something is saved; a row's text is separate lines, no longer joined by a middle dot.",
"  Left for later (tester): several qa/households/*/goals checklists still name the removed 'Needed each month' tile.",
])
m("um", "m2", "Policies and two more", "Policies, Auto home umbrella and Cash-value model say what is missing in words", [
"  Additions to compute and no figure moved: policies compute.js gains COVER_KINDS and coverSummary(byPerson); cash-value's items gain missingKeys. Property's checks[].title is unchanged ('Worth adding: ...' is added by the view). Three commits, one per page; tests/first-view.known.json goes down.",
"  Policies leads with who has which insurance and its filled button is 'See how much coverage you need' ('+ Add another policy' stays, outlined). Auto, home, umbrella shows gaps in amber and suggestions as suggestions. Cash-value model asks the years paid first and keeps its figures in a shut part titled 'The figures'. On screen the word is 'coverage' or 'insurance', never 'cover' as a noun (tests/wording.test.mjs).",
"  Gone: Cash-value's button 'Thinking of buying one?' (Term or permanent is a row of 'More on this'); 'Is the coverage still needed?' is that row's question, same words.",
"  Left for later: Policies cannot be opened with a kind already chosen, so 'Add the car policy' opens it plainly; Auto, home, umbrella's fold says 'Policy terms all entered' with a blank deductible (as before).",
])
m("um", "m3", "Allocation, Stocks by age", "Allocation's rows say now and aiming for; Stocks by age says your mark in words", [
"  Additions only and no figure moved: allocation/words.js gains rowNow, rowValue, rowPill, rowSub, stockSum, driftHead, driftLede, ruleWords, ruleStatus; glide-path compute.js gains TYPICAL and isTypical, risk.js youWords and youColor. tests/wording-review.test.mjs reads its pinned sentence from words.js.",
"  Allocation: each row is the kind, a pill ('too much', 'too little', 'on track'), '58% now' and under it 'Aiming for 50%' with what to sell or buy; the first card is one headline and one idea whose stock share is the same figure Holdings and Stocks by age say (the exact shares added up and rounded once, never the rows' rounded percents summed); the drift rule is in 'How this is worked out'. Stocks by age: the mark is amber only when the verdict is more or fewer stocks than the path, and the chart's sentence is said under it.",
"  Left for later: a labelled dot on the chart needs modules/retirement/charts.js (shared); the amber mark sits near the dotted target-date line's colour.",
])
