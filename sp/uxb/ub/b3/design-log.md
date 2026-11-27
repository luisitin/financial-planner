## 2026-11-26  Unmarried partners and tax (j2-F35)
Finding: two adults who are partners, not married, were taxed as one Single return with both pays and one deduction ("owe about $5,744 in April", left-over about $660 a month low for invented Ana and Bo).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: two Single returns where every pay names one of them (IRS Pub. 501, 2026 figures from irs.gov); no April figure for the two together anywhere in Your plan or the Federal estimate.
Changed: core/math/tax.js, taxes/federal (compute, minimum-tax, view, README), overview/plan compute, overview/setup compute ("Not counted yet" row only when a pay names no one).
Rule: never show one joint tax figure or one April verdict for people who file apart; say "Each of you files your own tax return".

## 2026-11-26  What to do next never hands back finished work (j1-plan-next-already-done)
Finding: "Make a plan to pay off what you owe" stayed after the debt plan was saved.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a finished guide, or one whose plan is saved, leaves the list; a saved debt plan becomes the real-life act ("Pay $500 a month on Credit cards and Car loan: debt-free by March 2029").
Changed: overview/setup standing().
Rule: a next step is something still to do in real life, never a page already completed.

## 2026-11-26  Your plan: order, rows on a phone, honest calm (j1-plan-layout, p1-30, p1-03, p1-01)
Finding: answers came before "What to do next"; rows squeezed figure and sentence side by side; "Nothing urgent" beside three "Not worked out yet".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: In short, then What to do next (three rows), then the answers; below 520 px title and figure on one line, sentence full width beneath; headings follow their rows; "See our 1 guess"; when answers wait, say what they wait for and link to it.
Changed: overview/plan view.js, compute.js, words.js.
Rule: never say "nothing urgent" while an answer is missing; a heading names only what is under it.

## 2026-11-26  Goals and dots tell the truth (j1-goals-on-track, j1-plan-dots, j2-F38, j3-01)
Finding: "1 goal: all on track" for a fund with nothing going in; grey dots where the Dashboard showed colour; "behind" though the left-over could pay; the retirement verdict named no age.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no date and no monthly amount is "not started: no monthly amount yet" (grey); one goal is named with its figures; dots take the Dashboard's status with a small "(our guess)" tag when the row rests partly on a guess; "behind" only when the left-over cannot cover it, else the move ("put $1,670 of the $3,884 you have left toward ..."); "The money lasts if you stop at 65", "(our guess)" while no age was typed.
Changed: overview/plan compute.js, words.js, view.js.
Rule: green needs money going in; a verdict names the assumption it rests on.

## 2026-11-26  One left-over figure (p1-06, j1-leftover-figures, j1-verdict-gate)
Finding: "$3,884 left" beside "about $58,000 a year" could not be added up; the figure was rounded four ways; the answer was held back though the guesses' whole range agreed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: Your plan says only "after tax, bills and saving", whole dollars as on the Dashboard, names a saved debt extra once; an "about" figure marked "(our guess)" when it stays above $0 at both ends of the guesses.
Changed: overview/plan compute.js.
Rule: show a figure resting on our guesses whenever the verdict is the same at both ends of their range.

## 2026-11-26  Plain words for the match step (j1-words 1)
Finding: "Check if Riley's job matches retirement saving" made a reader stop.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Ask if Riley's employer adds money when Riley saves for retirement".
Changed: overview/setup compute.js revealWords.
Rule: say the act in the person's words, not the industry's ("match").
