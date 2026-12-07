import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("uo", "o1", "Social Security", "Social Security opens on its answer and one line", [
"  View only (compute untouched, no figure moved): view.js gains heroLine(d, money) and FUTURE_LABELS. The owner's folds stand (one per person, the first open, the one just saved stays open).",
"  The top reads '$58,656 a year from Social Security' and one line naming each person's monthly amount and age; the survivor and spouse sentences are one shut row under the people ('If one of you dies · the smaller stops'); a person with no figure reads 'not set yet' and opens on the form. Words a test may pin: Future earnings reads 'Same pay until I retire' and 'No more pay from now' (stored values unchanged).",
"  Also in this landing, for every builder: qa/first-view-lib.mjs counts its settle limit (SETTLE_MS, 3 s) in the process's own processor time, with a 20 s wall-clock stop (SETTLE_WALL_MS). On a busy machine Will the money last? was sometimes counted half drawn ('What this answer rests on holds 0 figures'); the whole check still runs in about half a minute.",
"  Left for later: for a household paid Social Security through an Income line (the retired couple's Ruth) the hero still says 'Type the monthly amount your statement shows' (hasData is compute's, read by other pages).",
])
m("uo", "o2", "HSA and FSA", "HSA and FSA asks one question first, by chips, with Save in sight", [
"  One addition to compute and no figure moved: taxes/hsa-fsa/compute.js gains coverLimits(plan, year) from the same sum compute() uses; the view's answerFor gains the case fsaOnly. No new field: 'Not sure' leaves taxes.hsa.coverage out, which every page already reads as one person.",
"  Under 'The figures' the page asks 'Does your health plan allow an HSA?' with four chips, then one box, 'What you put in this year', whose help says the limit for the answer; the rest waits under 'More details (optional)'; Save with no chip picked saves nothing and says what to pick; Save goes through ui.undoable. Nothing folds on a save (R17 and the owner's F4 stand).",
"  Left for later: 'Not sure' saved with an empty box draws again with no chip on; the empty hero still ends 'Type what goes in below.'; at 320 px Save is below the first screen.",
])
m("uo", "o3", "Estate documents, Beneficiary audit, Legacy goals", "Estate papers are named as people say them; Beneficiary audit says each row's mark in words", [
"  Additions only: estate/documents/compute.js gains paperName, paperNameIn, paperGroups and adultCount (item labels, personName and nextPaper's words are as they were; compute() output unchanged). Beneficiary audit's rows carry word pills in place of emoji; its own first-view cap in module.test.mjs is 135 words (was 110) for them.",
"  Estate documents: 'Your will', 'Ana's will' in place of 'Will: You'; the intro is two sentences with the rest in the shut row 'More about these papers'; the three estate pages end with 'More on this' as questions. Legacy goals draws those rows only when someone is listed (its empty first view stays inside 100 words).",
"  Left for later: nextPaper()'s button still reads 'Start here: Will for Ruth' (pinned by tests, exported).",
])
m("uo", "o4", "Check a statement, Statement reader", "Check a statement is one sentence and the answer first; Statement reader fits a phone", [
"  View only. Check a statement: one sentence over the form (the Account box is left out when one account has transactions), a balance below zero by a typed minus or a tick under 'A balance below zero?', the answer first ('It matches: ...' or 'Off by $58.88: the statement ends lower'), the ideas card is 'Where to look' (was 'What could explain it'). Statement reader on a phone with no computer: one card and a filled 'Import a bank file'; nothing off the edge at 320 px.",
"  The owner's choices of 2026-09-15 on Statement reader stand; modules/ai/health.js is untouched. tests/first-view.known.json: Statement reader's entry is gone (within its budget).",
"  Left for later: the result of a check is not kept after a reload; with the computer the helper pill wraps to two lines at 320 px (core/ui/base.css).",
])
m("uo", "o5", "Asset location, Dividends", "Asset location leads with what moving could save; Dividends names the boxes to type", [
"  Additions only and no figure moved: asset-location compute gains inSentence and noKind, its view heroFor, swapLine, unsortedLine and RULES; dividends compute gains taxBoxes and BOXES_HREF, its view boxesFor, noneFor and BOX_NAMES. compute() output and its notes are unchanged (the view skips drawing the tax note).",
"  Asset location: 'Two swaps could save about $155 a year in tax' and one sentence; kinds keep their names in sentences ('US stocks'); a holding with no kind gets 'Pick a kind for ACME' in place of an ideal mix; the rates and rules of thumb are in 'How this is worked out'. Dividends: a card with the two amounts for Federal estimate's boxes, named as they read there, and one outlined button to them.",
"  Left for later: neither page has a filled button on its first view; a word a person can tap for its meaning needs core/ui.",
])
