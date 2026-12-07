import os, sys
here = os.path.dirname(os.path.abspath(__file__))
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
m = c2["main"]
m("up", "p1", "Financial statements, Annual review pack", "Financial statements and Annual review pack lead with the answer", [
"  View only (neither compute.js changed; modules/reports/report-kit.js untouched): statements/view.js gains statementsAnswer(d, { money }); annual-review/view.js gains reviewAnswer(d, { money, pct, longDate }) and healthWords. The kit's own print row is left out on these two pages; the print button sits under the answer, the page's one filled button.",
"  Financial statements: 'Your net worth is $287,100' and up to four short lines, then the sheet, whose headings say the plain name first ('What you own and owe (the balance sheet)') and whose totals below zero are said in words ('Short $480'), no brackets. Annual review pack: a headline from the year ('Your net worth is up $30,100 since January 1, 2026, to $287,100'), the year chips redraw without writing the plan, and empty sections are named in one line instead of drawn empty.",
"  Buttons a guide may name: the statements page's empty-plan button is 'Add what you own' (was 'Net worth'), with an outlined 'Add what comes in'.",
])
m("up", "p2", "Contribution limits", "Contribution limits says no room without pay, in plain account words", [
"  View only (compute.js untouched, no figure moved). A household with no pay from work (a pension and Social Security only) sees 'Add your pay to see your room', why, and one filled 'Add your pay', in place of '$8,600 of room left' it could not use. The first card says the room left and what goes in out of what is allowed; rows say 'includes $8,000 extra allowed from age 50' in place of 'catch-up'; the page ends with 'More on this' as short questions.",
"  Left for later: compute's own note inside a shut part still says 'catch-up'; a person whose wages are typed only on Federal estimate also sees 'Add your pay' (the README says so).",
])
m("up", "p3", "Retirement contributions", "Retirement contributions' first card says what the plan has", [
"  A new pure helper beside the view, modules/retirement/contributions/lead.js (leadOf, askKind), builds the first card's words; compute.js is untouched. docs/CONVENTIONS.md: the page is off the 'Not converted yet' list (Remove this contribution and the one-tap answers go through the shared Undo).",
"  With a 401(k) and nothing going in: 'Nothing goes into Riley's 401(k) in this plan', one sentence on the match, the filled 'Add what Riley puts in' and the two outlined answers in the same card (no separate question card). With money going in the card is as before. Words a test may pin: the filled button 'Yes, it matches: add what X puts in' now reads 'Add what X puts in'; the muted line 'First add the retirement accounts themselves ...' is gone.",
"  Left for later (the owner's): folding the open form for a household that has stopped work (R20).",
])
m("up", "p4", "Ask the plan, Plan critic and Explain a page", "The AI pages say the helper's state in one true line", [
"  modules/ai/health.js: additions only (the down-state words and the four detail rows moved in from the assistant view; aiHealth, healthWord and healthWords are unchanged, so Settings, Dashboard and Categorize read as before).",
"  With no helper on this device: a grey 'This device has no AI helper set up.', the filled 'See your plan's own answers' and a shut 'How to switch it on' (was 'Show details'); 'Try again' is the filled button only when trying again can help (the computer not reached, the helper not answering), and says 'Checked again just now.' after. The helper program's name appears only inside 'How to switch it on'. Plan critic and Explain a page say the same sentence after their button is tapped and no longer show 'Open Settings' where Settings cannot fix it.",
"  Left for later: Settings' own AI part still names the helper program on a phone with no computer (Settings' words are the owner's); the Categorizer page is untouched.",
])
m("up", "p5", "Performance", "Performance gives one answer and shows each account once", [
"  View and words.js only (compute.js untouched; PW.heroTitle, heroPart and shareOfWhole keep their meaning). Two tiles ('Brokerage earned', 'Plan counts on'), one card of shut rows (each holding's gain, more stretches, the period, what to compare with, how it is worked out), then 'More on this' as questions. Gone: the Growth tile, the separate account card, 'Reading the two numbers'.",
"  With two or more measured accounts one 'Each account' card has a record per account; 'you earned' is added only when the two returns are a point or more apart; where money taken out hid a gain or money added hid a loss the page says what the investments themselves made.",
])
