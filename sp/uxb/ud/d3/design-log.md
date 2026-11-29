## 2026-11-26  What to do with spare money: the answer, three steps, the rest one tap away (p1-09)
Finding: Next best action had a clear first card, then three screens of wall under a consultant's title: each month's money in seven rows, eleven steps each with a sentence, a blue date line that looked like a link and a gray reason, and a hand-written "Why this order" quoting forum wikis.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the page is called "What to do with spare money"; after the hero, "The order" shows the step just done, the one now and the next still to do, each a title and one line; a step to check or resting on our guesses stays in view; the rest is "N more steps"; the month and the reasons are "How this is worked out".
Changed: modules/overview/next-best-action (module.js title, view.js), its README and tests; tests/first-view.known.json (figs 37 to 10, words under budget).
Rule: a list of steps shows the one done, the one now and the next; a step's reason lives on the page it opens.

## 2026-11-26  The check-in saves the totals in place (p1-12)
Finding: the monthly check-in's step "Save the month's net worth" sent the person to Net worth to find "Save today's totals" at the foot of that page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the step is done where it is asked: the hero's filled button is "Save today's totals", it writes the same totals as Net worth's button, and the green line names the figure with an Undo.
Changed: modules/overview/monthly-review (compute.js saveTotals, totalsBefore, putTotalsBack, totalsNow; view.js; README); tests/ud-d3-overview.test.mjs.
Rule: a step of a checklist that is one tap of saving is done on the checklist, never by sending the person to another page's foot.

## 2026-11-26  The check-in in plain words (p1-13, p1-24)
Finding: "The October 2026 check-in" broke at "check-" on a phone; "File what came in" read like income; three gray "optional" pills; month chips with no label, newest first, under the button.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Your October check-in" (year only when not this year, "check-in" never broken); "Add this month's bank file", "Sort the new transactions", "Compare spending with your budget" with "(optional)" in the line; "Which month" chips under the hero, older first; a done step is a green tick and "Done".
Changed: modules/overview/monthly-review (compute.js step titles and two details, view.js, README); tests/ud-d3-overview.test.mjs.
Rule: a heading never breaks inside a hyphenated word; "optional" is a word in the line, not a pill; a done step is a green tick and the word "Done".

## 2026-11-26  Quick answers: the question first, the answer in one bold line (p1-14)
Finding: Quick answers opened with about 1,000 px of plan recap; each row put the answer above its question and three to six lines of detail under it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a row is the question as its title and the answer as one bold line; the detail is on the page the row opens; the list goes through rest(). The reviewer's "three rows and 2 more answers" was not taken: R19 never hides fewer than three rows, so five two-line rows show.
Changed: modules/overview/quick/view.js, README, module.test.mjs; tests/first-view.known.json (420 words and 12 figures to 340 and none over budget).
Rule: a row that answers a question names the question first and gives the answer in one line under it.

## 2026-11-26  A quick answer says yes or no, and green only for good news (p1-15)
Finding: "Will my savings last?" put a green "Saved. It lasted in 18 of 69 stretches." over money that ran out 51 times in 69, and its sentence ("In most stretches since 1928 ...") never said yes or no.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each case opens with its answer ("Yes.", "Very likely.", "Maybe.", "Probably not.", "No."); the line after a save is green only for "all" and "most", otherwise no line at all (fix round P9: the grey "Worked out from your numbers." box said nothing; the answer itself takes the focus and is read out). Earlier: a plain notice "Worked out from your numbers."; "periods" instead of "stretches".
Changed: modules/overview/quick/compute.js (lastWords: words only, plus `good`), view.js, README, module.test.mjs.
Rule: a confirmation is green only when the news it carries is good; over bad news it is plain.

## 2026-11-26  How am I doing? in plain words, sources once (p1-19)
Finding: the page spoke a survey's language ("Against families whose head is 35 to 44 (the Federal Reserve's 2025 survey)", "median $155,600", "0.9x pay", "you 0.0x pay") and printed a source line under every card; an empty page's only button was the bare word "People".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one plain sentence under the answer; "typical household your age", "years of pay", a zero in words; the sources once at the foot in "Where these numbers come from"; title "How am I doing?"; empty button "Add your birth date ›".
Changed: modules/overview/benchmarks (module.js, view.js, README, module.test.mjs); tests/first-view.known.json (340 words, 28 figures to 250, 23).
Rule: sources are said once per page, at its foot, one tap away; a ratio is said in units a person knows ("years of pay").

## 2026-11-26  Our guesses: sources by publisher, what is left, the range (p1-17, p1-27, p1-16)
Finding: "Where our guesses come from" opened into 70 tables (16,864 px); after "These look fine" the hero still said "2 to look over" and an empty "Better guesses" card stayed; a rate of 1350 was answered "Type the rate as a number".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the part "Where these numbers come from" lists one row a publisher, each opening its tables, single-table publishers together under "Others"; the hero says "Looked over on Nov 26. N figures are still our guesses."; the emptied card is not drawn; a rate too high says the range (0 to 60 for an interest rate).
Changed: modules/overview/guesses/view.js (the sources fold drawn by part(), not by hand), README, module.test.mjs.
Rule: a long reference list is grouped by who published it, each group one row that opens; a box that refuses a number for its size says the range.

## 2026-11-26  Needs attention: one start on a new phone, pills under the title (p1-22, p1-25)
Finding: on a new phone Needs attention listed four chores, each opening a raw page; a row's pill dropped to its own line, indented further than its title; "fix" was amber beside a red dot; "to fix, to check, to do" were never explained.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the sibling empty state ("Nothing to look at yet", one sentence, filled "Set up my plan ›"); the pill under the title, flush left; "fix" red; the hero says "to fix now", "to check" and (fix round P11) "can wait", the pills saying the same words ("fix now", "check", "can wait") and a set-up row "to set up"; first "for when you have time".
Changed: modules/overview/alerts (view.js with scoped CSS, two compute sentences, README); tests/first-view.known.json (empty 120 words: now under budget).
Rule: a status pill sits under its row's title, flush left, in the colour of the row's dot.

## 2026-11-26  A goal says by when and why it waits (p1-29)
Finding: the Life timeline and the monthly check-in said goals were "due" (a bill's word) and waited for "their turn on Next best action" (a page's name, not a reason).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared sentence: "$20,000 by June 30. Behind: needs about $1,200 a month." / "$8,000 by October 1. Saving starts in December, once the emergency fund has one month in it." (the reason named from the step that finishes as the goals' turn starts; the year only past the next twelve months).
Changed: modules/overview/timeline/compute.js (goalLine and its helpers: words only), modules/overview/monthly-review/compute.js (uses them), READMEs, tests. Plan health score's copy of the old sentence is another track's.
Rule: a goal is "by" a date, never "due"; a wait gives its reason, never a page's name.

## 2026-11-29  Fix round after two critics (ud/d3)
Finding: the critics found the old page name "Next best action" still on Goals, Goal prioritizer, Pay off debts, AI critic and Contributions (and the search could not find it by that name); a 60-word, six-figure row in "The order"; step numbers that jumped (3 then 6); a third control asking for the spending; the check-in's net-worth row still sending people to Net worth's foot; no button after the save; "October" and "October 2026" on one page; Quick answers' "69 30-year periods"; survey words and an 11 px label on How am I doing?; Our guesses' "looked over" line 1,000 px from its button; Needs attention's legend and pills in different words; the Timeline saying a goal's date twice.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: every other page names the page by its registry title, and "next best action" stays one of its search words; Goals says why a goal waits in the Timeline's words; a row of The order is one short line (at most 20 words and two amounts; the life-insurance step its own title); no numerals on The order (tick, filled dot for now, open dot for the rest); the card under the order says only the other guess ("Jo's pay ... changes what is left each month the most") while the hero asks for the spending; the pill a block of its own; Ruth's hero "and your tax-saving retirement accounts are full". The check-in's net-worth row saves in place while it is to do ("Tap to save them."); Housekeeping's "Save today's totals" opens Net worth at its Over time card; after the save the hero's filled button is the first thing worth a look ("Check the goals ›") and the Finish button is outlined, the lede keeps "check-in" whole; when nothing is left, the finish card comes right under the hero; every month on the page and on a step's back link is "October" (the year only when not this year); the green line's date is the row's ("on 11/29/2026"); "The app works without one". Quick answers: "thirty-year periods", the answer takes the focus, five plan answers still all show (a fold would be a third part outside the parts card, S2). How am I doing?: "About 1.8 times what a typical household your age has ($155,600)", "Nothing in retirement accounts yet", the bar's two labels as text in --fs-sm under the bar. Our guesses: "✓ Looked over on Nov 29." beside the button until a guess newer than the look appears; a publisher's name is not repeated in its own row; the status stays "18 publishers" (20 characters at most, S3). Needs attention: legend and pills "fix now", "check", "can wait", set-up rows "to set up". Timeline: a goal row's date line is left out when its sentence says the date.
Changed: modules/overview/{next-best-action,monthly-review,quick,benchmarks,guesses,alerts,timeline}, modules/overview/guide/frame.js (reviewName), modules/goals/goals, goals/prioritizer, debt/payoff, ai/critic, retirement/contributions views; tests (ud-d3-overview, ud-d3-words-back.mjs, the three digest tests, net-worth #35 list); tests/first-view.known.json (three entries lowered or removed).
Rule: a renamed page is named by its registry title everywhere, and its old name stays a search word; a list row is one short line; numbers on a list only where every step is shown; a save's next step is the hero's filled button.
