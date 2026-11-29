## 2026-11-26  Unmarried partners and tax (j2-F35)
Finding: two adults who are partners, not married, were taxed as one Single return with both pays and one deduction ("owe about $5,744 in April", left-over about $660 a month low for invented Ana and Bo).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: two Single returns where every pay names one of them (IRS Pub. 501, 2026 figures from irs.gov), and each one's own April from their own paychecks on every page that says April (fix round: Federal estimate, Withholding check, Quick answers, Estimated payments, Needs attention, Tax report, Your plan); where a pay names neither of them, no April figure anywhere and one "Say whose pay is whose" button.
Changed: core/math/tax.js, taxes/federal (compute, known, minimum-tax, view, README), taxes/withholding, taxes/estimated, taxes/brackets, overview/quick, overview/alerts, reports/tax, household/people (no "change your filing status" for partners), overview/plan compute, overview/setup compute ("Not counted yet" row only when a pay names no one).
Rule: never show one joint tax figure or one April verdict for people who file apart; say "You each file your own return", never "filing separately" (a married status) for people who are not married.

## 2026-11-26  What to do next never hands back finished work (j1-plan-next-already-done)
Finding: "Make a plan to pay off what you owe" stayed after the debt plan was saved.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a finished guide, or one whose plan is saved, leaves the list; a saved debt plan becomes the real-life act ("Pay $500 a month on Credit cards and Car loan: debt-free by March 2029").
Changed: overview/setup standing().
Rule: a next step is something still to do in real life, never a page already completed.

## 2026-11-26  Your plan: order, rows on a phone, honest calm (j1-plan-layout, p1-30, p1-03, p1-01)
Finding: answers came before "What to do next"; rows squeezed figure and sentence side by side; "Nothing urgent" beside three "Not worked out yet".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: In short, then What to do next (three rows, each with one short line written for it, moves with an amount first), then the answers; below 520 px title and figure on one line, sentence full width beneath; headings follow their rows and a one-row group has none; "See our 1 guess"; when answers wait, say what they wait for and point at the filled button; with nothing to do but an amber or red answer, name that one ("This year's tax: ... $1,241 of it is past due").
Changed: overview/plan view.js, compute.js, words.js.
Rule: never say "nothing urgent" while an answer is missing or amber or red; a heading names only what is under it, and never repeats its only row.

## 2026-11-26  Goals and dots tell the truth (j1-goals-on-track, j1-plan-dots, j2-F38, j3-01)
Finding: "1 goal: all on track" for a fund with nothing going in; grey dots where the Dashboard showed colour; "behind" though the left-over could pay; the retirement verdict named no age.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no date and nothing going in is "not started: no monthly amount yet" with nothing saved, "nothing going in each month yet" with money in it (grey); one goal is named with its figures; dots take the Dashboard's status with a small "(our guess)" tag when the row rests partly on a guess and its sentence does not already say so; "behind" only when the left-over cannot cover it, else the move ("put $1,050 of the $1,245 you have left toward next home ...", or for several "the 3 with dates need about $1,664 more a month between them, and the $3,884 you have left covers it"); the retirement verdict names the stop age of whoever is still to stop work only ("The money lasts if you both stop at 65, the usual age"; nobody left, no age).
Changed: overview/plan compute.js, words.js, view.js.
Rule: green needs money going in; a verdict names the assumption it rests on, and only for people it still applies to.

## 2026-11-26  One left-over figure (p1-06, j1-leftover-figures, j1-verdict-gate)
Finding: "$3,884 left" beside "about $58,000 a year" could not be added up; the figure was rounded four ways; the answer was held back though the guesses' whole range agreed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Your plan says only "after tax, bills and saving", rounded as the Dashboard rounds it (whole dollars; the nearest $10 while it rests on our guesses), names a saved debt extra once; "$600 a month" with "Even if you spend a good deal more than we guessed, some is still left." when it stays above $0 at both ends of the guesses, and What to do next then no longer says it "is not known yet". The Dashboard, Get started's done page and Next best action still hold it back (other tracks' files; proposed to the lead).
Changed: overview/plan compute.js.
Rule: show a figure resting on our guesses whenever the verdict is the same at both ends of their range.

## 2026-11-26  Plain words for the match step (j1-words 1)
Finding: "Check if Riley's job matches retirement saving" made a reader stop.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Ask if Riley's employer adds money when Riley saves for retirement".
Changed: overview/setup compute.js revealWords.
Rule: say the act in the person's words, not the industry's ("match").
