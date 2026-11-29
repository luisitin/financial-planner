# Design log

Every design decision the owner made, so no future session re-argues it. Newest first.
Written by the design-review loop (`.claude/skills/design-review/SKILL.md`, launched with
`Design-Review.bat`) and by anyone who changes the look on purpose.

Format for an entry:

```
## 2026-11-26  Dashboard: one start on a new phone (j2-F05, p1-04)
Finding: a new phone saw six numbered, tappable setup rows competing with the one button, and "Set up my plan" opened a second welcome screen.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a plain preview with no numbers and no links ("Your plan will show": four lines, then one quiet line "Rough numbers are fine. Stop any time."), one filled "Set up my plan" that opens the first question directly; that question's own Back returns to the Dashboard (`?from=home`), not to a second welcome. A long filled label is balanced over two lines so its chevron is never alone.
Changed: modules/overview/dashboard/view.js (WILL_SHOW, WILL_NOTE; the six-row list is not drawn while a filled button above names the next thing), modules/overview/setup/view.js (Back on question 1 with ?from=home).
Rule: the Dashboard never draws a second walk beside the path; a preview of what is to come has no numbers and nothing to tap.

## 2026-11-26  Dashboard: where the plan is kept (p1-21, j2-F04)
Finding: a phone was told its plan is "on your own computer".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "It stays on this device; nothing goes to the cloud." (Get started's sentence); on a device connected to the PC (the pill says "Saved on your computer"): "It is kept on your own computer; nothing goes to the cloud."
Changed: modules/overview/dashboard/view.js (PRIVACY, PRIVACY_PC, privacyWords).
Rule: say where the plan really is for this device: "this device" when it keeps the plan itself, "your own computer" only when it is connected to the PC.

## 2026-11-26  Dashboard: one decision when a figure is missing (p1-05)
Finding: half-way through setup the Dashboard asked for the same missing spending three ways and carried a separate question card.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inside the where-you-stand card, "What you spend is missing." / "Typical for a household like yours: about $2,910 a month.", then right under it a filled "Type what you spend" (Get started's one-box spending question, whose Save returns to the Dashboard) and an outlined "Use $2,910 for now" ("Use the typical figure for now" while amounts are hidden; the guesses page's own writer, with Undo); the rows that wait on it are not drawn, and rows about other things come after the two buttons.
Changed: modules/overview/dashboard/view.js.
Rule: one missing figure is asked for once, where the person already looks, with its two answers together and never a count of what is missing; the button that says "type" lands on one box; rows that cannot be answered without it are not drawn.

## 2026-11-26  Dashboard: rows on a phone (p1-03)
Finding: a row's sentence was squeezed into a narrow column beside its figure on phones wider than 360 px.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: below 520 px, title and figure on the first line and the sentence full width beneath; the title wraps on its own so the figure stays on the first line at the largest text.
Changed: modules/overview/dashboard/view.js (its own style block).
Rule: on a phone a status row is title and figure on one line, its sentence full width under them.

## 2026-11-26  Dashboard: tiles say empty figures in words (p1-34)
Finding: tiles showed "$0" and "0" for a near-empty plan and up to five lines of small print for a full one.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Nothing" for nothing owed (or nothing owned), "None yet" / "Set one" for no goal, "None of it in cash or easy to sell", and "None yet" for an emergency fund with no cash; a word is drawn one size down, as a six-figure amount is; one short clause per tile ("3 behind", "Owned minus owed").
Changed: modules/overview/dashboard/view.js, compute.js (goalsTileLine, words only).
Rule: an empty figure is a word, never larger than the money beside it, and a tile keeps to one or two short small lines.

## 2026-11-26  Dashboard: left over says only what it is after (p1-06)
Finding: "$3,884 left over" stood beside "About $58,000 a year builds up ...", which cannot be added up from it.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "After tax, bills and saving." only; the year's sum stays on Next best action.
Changed: modules/overview/dashboard/view.js.
Rule: a figure's sentence never carries a second figure a reader cannot reconcile with it.

## 2026-11-26  Dashboard: the retirement answer names its age (j3-01)
Finding: "The money lasts" never said which stopping age it was about, and the age was the app's default nobody typed.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "The money lasts if you both stop at 65" / "if you stop at 65 and Bo at 62", and the same clause before a verdict that is not good: "If you stop at 65: check the numbers first", "If you stop at 67: small changes help"; "(our guess)" (never split over two lines) only while nobody typed an age, nobody answered Get started's ages question and Assumptions still has 65; no age when nobody is still working.
Changed: modules/overview/dashboard/compute.js (retireAgeWords, withRetireAge), view.js.
Rule: every retirement verdict says the stopping age it assumes, and marks it "(our guess)" only when nobody chose it.

## 2026-11-26  Dashboard: what you own, mostly our guesses (j1-reveal-headline-guess)
Finding: Riley's first big figure was $13,400 owned, $11,000 of it a car the app guessed, with no word on the tile.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when guesses are more than half of what you own, the tile's small line names it in two small lines at most: "Mostly your car: our guess, $11,000" (else "Mostly our guesses"), and Net worth beside it says "Mostly our guesses", not "Partly".
Changed: modules/overview/dashboard/compute.js (ownGuessLine), view.js.
Rule: a headline figure that is mostly our guess says so on its own tile, naming the guess.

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

## 2026-11-26  After Add or Remove, the changed row, never a blank screen
Finding: j2-F25: after Add or Remove on a list page the screen was empty gray for most of a second (about five with a finger on the glass), with only the green line at its foot; on Expenses the "removed" line was then never on screen. The shell kept the old page height under the redrawn, shorter page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when the page drawn again after a save is shorter than where the person stood, the borrowed room goes at once and the row the save added or changed (with its green line just above it when both fit) comes 12 px under the top bar; after a remove, the save's green line does. A page still working out its answer, or long enough for the place, keeps the old hold. An earlier save's bottom note goes once this save's own line can be read.
Changed: core/place.js (before, afterSave, changedThing), core/app.js
Rule: a save never leaves the screen blank; what changed is on screen within one frame.

## 2026-11-26  Find a page: Best matches first
Finding: j1-search-rank, j2-F41: "debt" listed Pay off debts 9th, under every page of "Assets and debts"; "car loan", "died", "widow", "large print" found nothing useful.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while a word is typed the menu first lists up to five "Best matches" (the title is the word, a plain phrase is the word, the title holds it, then a title starting with it or a phrase holding it; the path's pages first in each), then "By topic", ranked as the 2026-09-15 entry says. Plain phrases added in core/search.js PLAIN.
Changed: core/search.js (bestMatches, PATH_PAGES, titleHit, PLAIN), core/app.js (buildNav)
Rule: the page named for the word is never below a topic's other pages; a plain question people type is added to PLAIN, not to a manifest.

## 2026-11-26  The topic Debt lists Debts; "Own and owe"
Finding: j2-F20: the list of debts was only under "Assets and debts", not under "Debt".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a topic may list a page of another topic first (core/groups.js `also`); the menu's Debt lists Debts first (only the menu: All pages and Help would raise their first-view word count, which may only go down, and Help's list lives in a compute.js this track may not touch; while a word is typed Debts is listed once). "Assets and debts" reads "Own and owe" (rule 14: "what you own", not "assets"). "What you own and owe" was tried first: it wrapped to two lines in the 272 px menu and raised the first-view word counts of Settings and Help, which may only go down.
Changed: core/groups.js, core/app.js (pagesInGroup)
Rule: a page lives in one topic folder; a second topic may list it with `also`, never by moving it.

## 2026-11-26  The way on is never a link to the page itself, never twice
Finding: p2, p1-28: "Continue your plan: Enter what goes out ›" on Expenses linked to Expenses and did nothing; empty Overview pages showed "Set up my plan ›" twice.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: on the page it names, the row reads "You are on the next step of your plan: enter what goes out." with no link; the row is hidden while the page's own filled button goes to the same address.
Changed: modules/overview/guide/frame.js (wayOn, sameWay, contRow)
Rule: one way on per page; it never points at the page it is on.

## 2026-11-26  A moved guess is named, or not said
Finding: j2-F26: "1 of our guesses moved with it." after every add, save and remove named nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: only a guess shown on the page saved is said, by name with its old and new figure ("Our guess for groceries went from $620 a month to $640 a month."); a guess shown elsewhere is not said here.
Changed: core/shell-words.js (movedWords), core/app.js, docs/CONVENTIONS.md
Rule: the shell never says a count of changes it does not name.

## 2026-11-26  A step of the path: one name, one slim strip
Finding: j2-F31, j1-step-names, p1-23, j2-F32, j2-F46, j1-guide-toast: each step had three names ("Your month", "Expenses", "See what's left each month"); its card took a quarter of the first screen; two filled buttons with a form open; "Show me where" pinned the whole task to the bottom.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one strip, "Step 2 of 8 · Your month" with its track (about 30 px; 76 px with its row of links, 126 px at 320 px with Largest text where the links wrap), and only when wanted one row of two text links on one baseline; the step's name in the strip, the bottom card, the top bar and the All steps list (the longer line under the next step only); what to do said once, in the bottom card, with a waiting step's 44 px "Add it ›" (not again in the strip); Next outlined only while another filled button of the page is on the screen with it, measured as the person scrolls (an always-open form far above leaves Next filled); "Show me where" only while the place is below the first screen, with a note of at most 12 words just under the top bar that leaves after 5 s or at the first scroll ("our guess" named only where a row carries the mark).
Changed: modules/overview/guide/frame.js (pathMode, showTarget, SAY_AT), core/app.js (frame.title), qa/flows/path-walk.js (selector)
Rule: a step has one name everywhere; nothing about the path is fixed to the bottom of the screen; the strip stays under about 80 px.

## 2026-11-26  Typing left behind is said on the next page
Finding: j2-F40: leaving by Next with a half-typed add form said nothing and the entry was not in the plan.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: leaving forward with a typed, unsaved form, the next page opens with one amber line, "Piano lessons ($90) on Your month was not added.", and "Go back and add it ›" (Back when just behind; the typing is put back) and "Let it go" ("Dropped. Nothing was added."). An edit names its row or box ("Mortgage payment: your change to $55 was not saved."; "Dropped. Mortgage payment stays as it was."). A form whose button saves nothing (a calculator's "See the answer", "Compare", "Work it out") is not said. One tap on Next leaves: the old red "tap again" warning stays only for boxes outside a form, which nothing carries. Back, Forward and a reload never show it.
Changed: core/place.js (unsavedOn, typedSummary, shortName, forgetPage), core/shell-words.js (unsavedWords, droppedWords, SAVES), core/app.js, modules/overview/guide/frame.js (the guard)
Rule: typing that would have gone into the plan is never lost silently, and is said once.

## 2026-11-26  A save's line is said once
Finding: j3-09: after Save settings the same 23-word sentence was on screen twice, the green line (first line under the top bar) and the bottom note.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a save's line partly under the top bar is brought to 12 px under it and no bottom note is drawn; a line too tall for that leaves a one-word bottom note, "Saved.". (A scroll-margin on .notice in core/ui/base.css would do the first part for every scroll; that file is not this track's.)
Changed: core/app.js, core/shell-words.js (SAVED_SHORT)
Rule: the same sentence is never on the screen twice.

## 2026-11-26  Text size in the menu
Finding: j4-01: larger text was five taps and a 1,400 px scroll away (System > Settings > Screen).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: right under "Hide amounts" (not at the menu's foot: the hide row moved to the top for the same reason on 2026-11-13), one quiet row "Aa Text size  A A A", each "A" drawn at the size it gives, Settings' own names as what a screen reader says, the size in use marked, one line at 390 px (two at 320 px with Largest), the same device setting; the menu stays open so the change is seen. Search "large print", "font", "hard to read" finds Settings.
Changed: core/app.js (textRow, its style inside the row and scoped to .nav-text), core/shell-words.js (TEXT_ROW)
Rule: the sizes have one name everywhere (Usual, Larger, Largest); a choice for this phone only never touches the plan.

## 2026-11-26  The first ten minutes: the seven questions fit a phone, forgive more, and keep Continue in sight
Finding: on a 390 x 844 phone Continue was below the first screen on most question screens (7 of 39 measured cases for the invented Riley and Ana and Bo had it on the first screen); "one question at a time" ran to two or three screens; a letter in a money box was dropped in silence ("8o000" became $8,000); typing pay switched off the assumed "A year"; Finish later asked first and scrolled its own button away; the mortgage's tax-and-insurance question left untapped counted as "No" (the payoff moved eight years); the first answer screen cheered over "not yet" tiles and put Next a screen and a half down (reviews j1, j2, p1, 2026-11-26).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Question 2 of 7" on the progress row, no emoji under 430 px, a tighter card; a chosen trio shrinks to one line "✓ I work  Change" (Q1's who-tiles only after a tap, since "Just me" is a default there); optional asks are quiet more.js parts shut until tapped ("Retirement plan at work?", "Any other money coming in?", the way to answer spending, a young worker's Social Security "We'll estimate it: about $X a month from 67  Change"); "Who pays you" became the quiet row "I work for myself"; no "Already retired" for someone who works; "alone or both?" not asked while each person has a box; pay of $12,000 or more with no How often turns "A year" on and says what that is a month; a letter in a money box is kept and said in red, Continue goes to it; Finish later always leaves and keeps the screen's typing for this tab; cards ask what is owed first, then "The minimum (about $X)" or "Type my own"; the spending help names the loans already counted, and a renter is asked the rent first; the emergency fund beside a debt at 10% or more says "one month of bills is enough for now. Pay the card first"; the untapped tax-and-insurance answer is "Not sure", drawn and saved; the first answer screen is Dashboard-like rows with one guess note, Next right under them and the remaining steps folded into "N more steps, about M minutes", with "No state tax yet" and "Add your state"; Get started says "7 quick questions, a few minutes, and you see where you stand", folds the tiles behind "One quick answer" and has one quiet exit "See an example plan first". After the critics' fixes (2026-11-27): the card's "Type my own" is the screen's own money box, opening empty with the cursor in it, beside "Minimum, about $X" as two pills of one size; a rate box keeps a letter and says it; Continue over a slip goes to the box itself (no amber notice); Finish later over a slip saves nothing on that screen and keeps it, and over a complete answer says "Saved: ..." on Get started and moves to the next question; "Question 2 has one thing left to tap."; self-employed reads "I work for myself, Change" with "Switch to: an employer pays me"; the estimated tax, a loan's owed/rate/year ("N more numbers") are quiet rows whose status follows their answer; Social Security is one quiet line for anyone under 55 not retired; spending has no ticked line, one quiet link "Easier to say what's left over each month?", the rent as a full-width box, and a whole month under the rent asked about in place; the emergency fund's debt line comes after the target, says "(our guess)" for a guessed rate and drops "then build to N" when covered; the first answer screen's waiting left-over is "Not yet. Needs your spending." with "Add it ›", and "Add your state ›" sits in the left-over row and opens question 1 on the state box; Get started's fold is "Or jump straight to one topic". After: the whole Continue button is on the first screen in 34 of 41 measured cases (7 before).
Changed: modules/overview/setup/view.js, modules/overview/start/view.js, core/ui/checks.js (moneyTypo), tests/ub-b1-questions.test.mjs
Rule: a question screen fits 390 x 844 with Continue on the first screen for a single household before anything optional is opened; a chosen one-of answer shrinks to one line with "Change"; an optional ask on a question is a shut more.js part that opens only for what it holds; a question left untapped saves what its own help says it does; a typed amount is never silently changed (a slip is kept and said in red under its box, and Continue goes to that box); a box that offers "Type my own" opens empty; a shut quiet row says its answer, never "optional" over one; a chosen chip is drawn like a chosen pill, never like the filled button.

## 2026-11-26  The numbers drawn (F-024): small pictures beside the figures
Finding: Net worth, Debts, Expenses and Goals had the numbers for a picture (the saved totals, each debt's months, each bill's share, each goal's progress) but drew almost none: the history was a 700 px list of dated rows, each debt's end only a clause in a dense row, the shares of spending a bar only when two bills shared a kind, and the goal bars had no words for a screen reader.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one shared helper, core/ui/spark.js, with three quiet pictures (a small line of points, a bar of shares, a progress bar), and on the four pages: the line of the saved totals inside the Net worth tile with the percent beside the change ("+$1,500 since 11/1/2026 (+0.5%)"; no percent above 100%, where the change is mostly accounts added since), the first date and "today" in small muted text under the two ends of the line (the line covers more time than the sentence), the dated totals one tap away in "Saved totals" (status "6, last 11/1/2026"); "When each debt ends" as a quiet row of bars on one scale (faded end = time the payoff plan saves; red end = a payment that alone never ends the debt; with a red end every bar shares the scale that leaves room for it, so each blue length is its months; the key names only the ends that are drawn; the shut status says "1 only on your plan" when a debt ends only through the plan); under each bill a trackless bar as long as its amount beside the biggest bill's (or bars by kind in "Where it goes", never both), and inside each of the two tiles "Bills you have to pay" / "Could be cut" a bar of that tile's own share of the month; a progress bar with words on every goal with an amount and on the "Saved so far" tile.
Critic round (a1, 2026-11-27): a two-tone bar under both expense tiles had no key and read as a progress bar (now one bar per tile); a bill's bar on a track read as "how much is paid" (now no track; the share written beside it was tried and dropped because it raised the first view's figure count, which may only go down).
Changed: core/ui/spark.js (new, tests/spark.test.mjs); modules/balance/net-worth, balance/liabilities, cashflow/expenses, goals/goals views, tests and READMEs.
Rule: a picture draws a figure the page already has; it adds no words to the first view (a new sentence replaces one or sits one tap away). It is drawn only when there is something to compare (two points, two parts), holds no text (so Hide amounts, the text size and a 320 px screen leave it whole), takes its colours only from base.css variables (one accent; green, amber, red only for good, attention, bad), and always says in words what it shows (role img and an aria-label, covered by Hide amounts). New pictures go through core/ui/spark.js, not hand-drawn bars.

## 2026-11-26  Printing a page (F-035)
Finding: the browser's Print on any page printed the app around it: the top bar, the menu (wide), every button, gray paper, cards cut across sheets.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one print block in core/ui/base.css: only the page prints, in ink on white, cards without shadow; the reports keep their own sheet. After the critics (a2-P2, P3, P4, P12): the page's name and the day print above the page ("Net worth · November 27, 2026", drawn by the shell from the top bar's title); cards flow across sheets and only small things stay whole (tiles, notices, table and list rows; a heading stays with what follows); a button that holds a row of the page (an account, a document) prints, only buttons of words do not; a card left with only its title and buttons, the words that lead into chips, and rows still being worked out (gray bars) do not print; each print rule with :has() stands alone, one :has() level, so a browser cannot drop it with another.
Changed: core/ui/base.css (@media print, last in the file); core/app.js and core/format.js (printTitle); tests/base-css.test.mjs.
Rule: Printing shows only the page, under its name and the day: no top bar, menu, scrim, buttons, chips or Next card, and no empty box where they were; light colours whatever the theme; cards flow, small things stay whole.

## 2026-11-26  "4 our guesses" on a folded part (F-037)
Finding: a folded part's status "4 our guesses" is not a sentence; a layperson asked "4 what?".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "4 we guessed" (one figure stays "our guess"). "4 boxes use our guess" was clearer still but is 21 characters (over the 20 a status may hold at 320 px) and two words more on every page that shows it (Rent vs buy and Big purchase are at their word budget).
Changed: core/ui/more.js statusOf; docs/OPTIONAL.md R25, R26; qa/first-view-lib.mjs STATE_OK; tests/more.test.mjs.
Rule: A part's guess status reads as a sentence after its title: "our guess" for one, "N we guessed" for more.

## 2026-11-26  Links inside a document (F-027)
Finding: on the builder page (system/docs) links inside the text ("MIT license", "AGENTS.md", "docs/PLAN.md") were 19 px tall.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: inline padding on links in rendered documents, so each takes a 44 px tap while the text keeps its lines.
After the critics: a link in a table (smaller text) has 3 px more below, so it is 44 px too (a2-P11). And at 320 px, when Save brings the first wrong box up, the form's title comes with it when both fit on the screen ("Add an account" was cut under the top bar; a2-P7, core/ui/dom.js bringTo).
Changed: core/ui/base.css (.doc a, .doc td a); core/ui/dom.js (formHead); tests/base-css.test.mjs, tests/ui-kit-helpers.test.mjs.
Rule: A box brought up to be fixed comes with its form's title when both fit under the top bar.
Rule: A link inside running text keeps the line as it is and still takes a 44 px tap (padding on the inline link, more below than above).

## 2026-11-26  Proper names in the gray guesses row
Finding: "Some of this uses our guesses: social security at full retirement age." The row lower-cased every label, proper names included, on about ten pages.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a label is kept as written and only its first letter lowered, never when it starts with a proper name (Social Security, Medicare, Medicaid, Roth, Marketplace, Treasury), an acronym or a word with a digit.
Changed: core/ui/dom.js guessNoteNames; tests/ui-form-guess.test.mjs.
Rule: Words joined into a sentence keep proper names and acronyms as written.

## 2026-11-26  Round steps on a chart's side
Finding: lineChart cut its side in quarters of the top value: "789k, 1.6M, 2.4M, 3.2M", "23, 45, 68, 90".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: steps of 1, 2, 2.5 or 5 times a power of ten (never under 1), the top label at or above the highest point, the step whose top leaves the least room above the line (on a tie 4 labels, then 5, then 3); a sixth label only when five or fewer would leave more than a quarter of the chart empty (Rent vs buy "0, 500k ... 2.5M" under a 2.06M peak, not "0, 1M, 2M, 3M"); a chart with nothing to draw labels only "0" (it read "0, 0.25, 0.5, 0.75, 1" dollars); labels of at most 5 characters, hidden amounts still hidden.
Changed: modules/retirement/charts.js (niceTicks, tickLabel); tests/charts.test.mjs.
Rule: A chart's side reads in round steps a person can add up in their head; the scale ends at the top label, and the lines use at least three quarters of the height when a sixth label allows it.

## 2026-11-26  Folds written by hand, drawn by the helper
Finding: "How steady is each job?" (Future pay), "More settings (stocks, tax, how much to take out)" and "What this answer rests on" (Will the money last?), "All the numbers" (Assumptions), the rules of thumb and the need year by year (Life insurance), "The last 12 months" and "Forms and records" (Side income) were hand-written folds: no status rule, no Settings tick, no place kept.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: each is a part of core/ui/more.js with the same title and line; reading parts ("What this answer rests on", "Forms and records") open with "Show how answers are worked out" and are kept on the phone; parts with boxes are not.
Changed: the six views, their tests and READMEs; qa/first-view-lib.mjs PINNED_TITLES; tests/first-view.known.json (counts lowered).
Rule: No fold is written by hand: a view draws every fold with part(), parts(), rest() or links().

## 2026-11-26  Twelve empty boxes on Side income
Finding: with no month typed, "The last 12 months" opened with twelve empty boxes, and the tax tile read in three pieces ("$2,225 / This income adds / of tax a year: ...").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the boxes one quiet tap away while none is typed (open after their Save and while a few months wait for more), with one filled button in the card, "Type the last 12 months", that opens the row and puts the cursor in its first box (a2-P8: the way on was only the quiet row; the hero no longer repeats the instruction); one tile for the share to set aside and the year in one sentence: "This income adds about $2,225 of tax a year: set aside about $185 a month."
Changed: modules/career/side-income/view.js, README, test.
Rule: A row of empty boxes is not a first view: it waits one tap away until the person has something to type, and opens while an answer waits on it.

## 2026-11-26  A tile that says its answer twice
Finding: Rent or buy's tile read "not in 40 years / Buying pulls ahead / renting stays cheaper".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: drop the line under the tile when it repeats the value.
Changed: modules/property/rent-vs-buy/view.js, README, test.
Rule: A tile's line under the label adds something; when it would repeat the value, there is none.

## 2026-11-26  Social Security leads with the simplest way
Finding: with no figure yet the hero led with "Paste the earnings table from your ssa.gov account"; the form's first boxes were the age and a five-line paste box.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: "Type the monthly amount your Social Security statement shows at full retirement age, and pick the age you plan to start."; the amount box first, the age second; the earnings record and future earnings under "More details (optional)", open by itself when a record is on file. After the critic: while a record is on file the amount box says it is not counted and how to use it instead (a2-P1); Save with nothing to save saves nothing and says what to type (a2-P5); with no adults on file the hero says only what the page is for, over "Add the people in your home" (a2-P10).
Changed: modules/retirement/social-security/view.js, README, test.
Rule: A page that offers two ways to give a figure leads with the one a person can do from a paper they have; the other is one tap away, and a box the plan does not count says so at the box.

## 2026-11-26  "More on this" on a step of the path (Life insurance)
Finding: on the plan path's step "Check life insurance" the "More on this" card stood open under the page (first-view rule S16).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: links() from core/ui/more.js: one shut row on a step; off the path a card whose row asks "What else could go wrong?".
Changed: modules/insurance/life-needs/view.js, README, test; tests/first-view.known.json.
Rule: (already R6 / S16) On a step of a path, "More on this" is one shut row.

## 2026-11-27  Whose job is uneven (Future pay)
Finding: the row "How steady is each job?" read "1 average, 1 uneven" (it was "Ana: average, Bo: uneven"); an unnamed second adult's pick had no label (a2-P9).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: within the 20 characters a status may hold (R25), the jobs that are not average by name ("Bo: uneven"); a count only when even that is too long; an unnamed adult after the first is "Person 2" in the line and over the pick.
Changed: modules/career/human-capital compute.js (earnerNames, steadinessStatus), view.js, README, test.
Rule: A status that sums up people names who is different, not how many.

## 2026-09-15  <item>
Finding: <what was wrong, in plain words>
Options offered: A) ...  B) ...  C) Leave as is
Owner chose: B
Changed: core/ui/base.css, modules/x/y/view.js
Rule (if any): ...
```

## 2026-11-13  Text size and light or dark, by choice
Finding: the app's text was one size (15 px) and its colours followed the phone with no say in the app; a person who needs larger print, or who wants the app light on a dark phone, had no way. (Gap design 9; WCAG 2.2 SC 1.4.4 "Resize text", W3C Recommendation of 5 October 2023, read 2026-11-13.)
Options offered: none; the builder decided it from the gap spec without asking. The designer reviews it in the next design review.
Builder chose: inside Settings' shut row "Screen", under the hide tick, two rows of three chips: "Text size" (Usual, Larger, Largest: the base text 15, 17 and 19 px, every other size stepping up with it) and "Light or dark" (Like the phone, Light, Dark). The first chip of each is on for a new phone, and the app then looks exactly as before. A chip acts at once, says so in green, and the shut row says what is changed ("larger text", "dark", "2 changed"). On this phone only, never in the plan; the choice is in force before the first paint on the next open.
Changed: core/ui/base.css (the size steps, the dark tokens again under `:root[data-theme="dark"]`, the phone's dark only when Light was not chosen; with larger text a fold's status and a record's value may wrap), index.html (`<script id="look">`), core/look.js, modules/system/settings/looks.js
Rule: a new size goes in a `--fs-*` token, never a bare px, or it will not grow with the choice; a page's own dark colours belong under both `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`, as in core/ui/base.css. Boxes stay at 16 px or more and taps at 44 px in every size.

## 2026-11-13  Hide the amounts on screen: a row in the menu, a tick in Settings
Finding: the app shows every balance in large type; a person opening it on a bus, at a desk or beside a relative had no way to look something up without showing what they have. (Gap design 8.)
Options offered: none; the builder decided it from the gap spec without asking. The designer reviews it in the next design review.
Builder chose: (1) the menu's first row, right under "Find a page" and over a hairline: "Hide amounts", which reads "Show amounts" while they are hidden (it was first built as the last row, under the 18 topics, and a review the same day found it 1,400 px down the menu: a tap and a long scroll). Two taps from any page, with no scrolling; the menu closes, the page is seen with its amounts as dots ("$•••", the sign and a minus kept; percentages, dates, ages and counts stay; a chart keeps its shape and loses the figures along its side), and the bottom note says so in green. (2) Settings gains one shut row, third after Plan basics and "How much to show": "Screen", with the tick "Hide amounts on screen" inside; the shut row says "amounts hidden" while they are. Boxes a person types in keep their figure, and a printout shows the amounts (printing is deliberate). Off on a new phone, on this phone only, never in the plan; "Erase the copy on this device" shows them again.
Changed: core/format.js (maskAmounts, maskAxisLabel, setHidden, hidden), core/look.js (new), core/app.js (look.start, the menu's row), core/ui/base.css (.nav-look), modules/system/settings/looks.js (new), modules/system/settings/view.js
Rule: hiding is done on the screen, after a page has drawn, never in `money()`: the same function writes the helper's questions, downloaded files and printouts, which keep their amounts. The Settings row is named with one word because Settings' first view is at its allowed count on the empty plan (200 words); the gap spec's name for it, "How this phone looks", is the plainer one and needs that count raised to 210, which is the owner's or the lead's to allow. The row is a folded card drawn like Settings' other folded cards: one `part()` on Settings would make the first-view check refuse the page's own folds.

## 2026-11-13  How much to show: the owner's toggles, one card in Settings
Finding: the owner, verbatim, 2026-11-12: "Allow a user to have optionality of complexity. Default to less is more and allow more complexity or toggles"; 2026-11-13: "it should stay simple by default. There should be ways for you to upgrade the complexity and the depth of it". Every page now opens short with its detail in quiet rows; nothing let a person who wants more see more everywhere at once.
Options offered: none; the builder decided it from the simple-first spec (opt spec 1.5 and 3.6) without asking.
Builder chose: one short card, "How much to show", second in Settings after Plan basics: its title, two ticks and the line "On this phone only; your plan stays the same." Both ticks are off on a new phone, on this phone only, never in the plan: "Show how answers are worked out" (every "How this is worked out" and the "N more ..." rows the helper draws start open on every page; never a part with boxes, an item, the menu or an add form) and "Show every box in forms" (a form's "More details (optional)" starts open). Each acts at once, says in green what it opened, and is undone by the same tick; the rows a person opened by hand are counted there with "Shut them all"; "Erase the copy on this device" forgets all of it. Nothing on any page asks about it, and Help answers "Can I see everything at once?". The first view got longer here, on purpose, and only here: Settings by 24 words (189 to 213 with a plan, over its budget of 200; 175 to 199 on the empty plan) and Help by the question's 6; tests/first-view.known.json was raised for both (Settings 220 and 200, Help 310 on the empty plan); every other page's count may still only go down. If the owner wants Settings as short as before, the card folds behind one row "How much to show" (one tap more before a tick).
Changed: modules/system/settings/show.js (new), modules/system/settings/view.js, core/app.js (detail.init), modules/system/help/compute.js; before it, the last hand-written "How this is worked out" folds (Performance, Tax lots and harvesting, Required withdrawals, How much to take out, Roth conversions) were drawn through the helper so the first tick reaches every one.
Rule: the card says only what is true on every page. While two forms' "More details (optional)" (Goals, Quick answers) are drawn by hand, the forms tick's green line and Help say "most forms"; the Settings test fails when the last one goes, and the words lose "most" in the same change. A person who never ticks sees every page exactly as before.

## 2026-11-12  Simple first; more detail is there for whoever wants it
Finding: the owner, verbatim: "Continue and be aggressive with OPTIONALITY. Allow a user to have optionality of complexity. Default to less is more and allow more complexity or toggles. We want subtle optional complexity".
Options offered: none; the owner asked for it.
Owner chose: simple by default, with the detail one quiet tap away.
Changed: this entry and the design rule in AGENTS.md; the pages follow in their own commits (first the retirement pages of the 2026-11-11 request: "What this rests on", the left-over answer, Assumptions, pay the tax later or now, the pay stub and bank file readers).
Rule: the first view of a page, card or form shows the least a person needs: the answer, a few rows, one action. Everything else stays available, one tap away, behind a quiet fold or toggle in plain words ("2 more numbers", "Set my own numbers", "More options"), never a second filled button and never a wall of boxes. A simple choice comes before an exact figure (chips or presets first, "Type my own" opens the box). A folded part never hides something of the person's silently: when it holds a figure they changed, or an error, its summary line says so and an error opens it. Opening or closing anything never changes the plan. Deeper pages are reached by "Go deeper" links, not placed on the main path. (The builder's reading of the owner's sentence; the owner can tighten or loosen any part.)

## 2026-11-06  One path from Get started to Your plan, with Next at the end of every page
Finding: the owner, verbatim: "when a layman clicks on something to go navigate it, at the end of it, there should be a way to go to the next part and the next part and the next part, right? It should be very easy to follow a set of steps to go from point A to point B, where point B is the final plan with everything in it and all the result pages." Four phone walks (a young renter, a family, a household near retirement, a retired widow) found 41 dead ends, five separate "walks" that never met (Set up my plan, seven guides, the Dashboard's six steps, Monthly review, Next best action), and the finished plan (Plan summary) only through the menu.
Options offered: the build spec of 2026-11-06, revision 2 (one path of steps chosen by the household, Next at the bottom of every page, one new end page, "Your plan").
Owner chose: asked for it; built as specified.
Changed: modules/overview/start/view.js (first open: "Let's build your plan", one "Let's go", the eight tiles folded behind "Just want one answer?"; the hero follows the path: questions, "Step 4 of 7", "See your plan"), modules/overview/dashboard/view.js (the one filled button continues the path while it is under way: "Continue your plan: <step> ›", "See your plan so far ›"; "See your plan ›" once complete), modules/overview/guide/view.js ("Stop following this guide" is not shown for the path, whose All steps page says "Your plan"), modules/overview/setup/view.js (the last question's screen ends with "What's next" and a filled "Next: <step> ›"), modules/overview/plan/ (new page, "Your plan"). The frame (modules/overview/guide/frame.js) draws Next on every page.
Rule: every page ends with exactly one way on (Next on a step of the path, "Next result" after Your plan, or one quiet "Continue your plan" row), except the Dashboard, Get started, the questions and Your plan, which lead the way themselves. No Next bar is fixed to the bottom of the screen (it rides over the keyboard and covers the page's own buttons); a long page has "Done? Go to Next ↓" at the top instead. The path says "Step", the setup says "Question". Do not add a second menu, a stepper beyond the bar's track, or a new "walk": a new step is a step of the path.
Review changes (two independent reviews of the first build): "Your plan" says "not finished yet" (no check mark, no "ready") while any answer is missing, and holds back "What to do next" and "You're done for now" until the gaps are filled; the setup screens opened from a row of Your plan lead back to it ("‹ Your plan", and Save); the reveal's list numbers only the steps and ends on an unnumbered "Then: your whole plan on one page"; an empty reveal says "You're set up. The numbers come next."; the cushion step waits on the accounts it needs like the retirement step waits on Social Security; the "Add it" link is 44 px; the step bar is full on the last step; the Dashboard of a plan with only questions answered links to Your plan and says "about five minutes for those, about 20 for your whole plan".
Not yet done in this change: the 44 pages whose own "Next" card should be renamed "More on this" (a scripted heading change, one commit, waits), and the first screen of each step page in plain words (commit 3).

## 2026-11-06  The household's view (user view) is the default
Finding: the owner opened the app from GitHub and got the developer screen: the menu shows "soon" pages and "N of M ready", the Dashboard shows build phases, and a phone with no PC is offered "Ask a question" and "connect your device to the PC". Owner, verbatim: "What is the link for the user-facing screen? ... the link that I use with GitHub takes me into more of a developer screen, where if I go on the top left and click the three lines, it shows what's ready and not. And I want a user-friendly screen where I can just view what is user-facing." and "Just make sure a layman can easily understand and use the page." and "things like ask a question or connect your device to PC should not be defaulted on a phone that has no connection to a PC or a way to connect to a PC, right? That's not something a layman would understand."
Changed: the user view is the default. Menu, search and All pages list only ready pages (no "soon", no "N of M ready", no "Hide coming soon", no phases); builder pages (Diagnostics, Docs) are never listed; pages that need the PC or the AI helper are listed only while it answers; the Dashboard's "What is coming" card is not shown (it is kept exactly as it was in the build view). This is the owner's newer word on Dashboard round 1 Finding 3 ("leave as is for now, once built it won't exist"): that choice still holds for the build view. The build view comes back with Settings > Advanced > "Show what is still being built", or ?view=build (and ?view=user to leave it).
Do not undo: the household's view never shows build progress, "soon" pages, or PC / AI helper / sync wording; the build view is for whoever builds the app.
Also (review 2026-11-06): the topic "AI assistant" is now "Helpers"; the pages that work without the AI (Voice notes, Glossary, Document reader) have plain icons, not a robot; the menu's first list says "Start with" until a few pages were opened; the status pill says "Saved on your computer" (not "Saved on PC") in the household's view; footers say "your own devices".
Changed files: core/view.js (new), core/app.js, core/ui/placeholder.js, modules/overview/dashboard/view.js, modules/overview/pages/view.js, modules/system/settings/view.js, modules/system/help/view.js, modules/overview/start/view.js.

## Pass 4 summary, 2026-09-16 (after Phase 5), 2 rounds
The builder's `qa/smoke-all.mjs` now does the mechanical sweep (errors, overflow, tap targets) at the
start of each pass: 54 usable pages, all clean after this pass. Rounds: the eleven retirement pages
(shared chart helper redrawn at phone size, run-out years collapsed, method sources folded, Social
Security folded per person) and one leftover small link on Emergency fund. Skipped on purpose: Will
the money last? (compute claimed by the builder for Phase 6) and the tax pages the builder has
already marked usable but still holds claims on; both join the next pass.

## 2026-09-16  Pass 4, round 2: Emergency fund
Finding: the last sub-44 px tap target in the app, an inline "Update them there." link.
Options offered: A) outlined button "Update balances on Net worth"  B) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

## 2026-09-16  Pass 4 (after Phase 5), round 1: the eleven retirement pages
Reviewed all eleven with the sample household (smoke-all profile). Will the money last? is left untouched this pass: the builder has its compute claimed for a Phase 6 change.
Finding 1: chart labels were about 6 px on a phone (640-wide drawing shrunk to 360); an all-zero History result drew an empty chart with ticks "1 1 1 0 0".
Options offered: A) phone-size drawing (labels 11 px), capped at 560 px on desktop, a sentence instead of an empty chart  B) labels only  C) Leave as is
Owner chose: A
Changed: modules/retirement/charts.js (shared look-only helper), modules/retirement/historical/view.js

Finding 2: Year by year listed 27 identical "$0 ... short" rows after the money ran out.
Options offered: A) one collapsed row "2059 to 2085: nothing left; about $73,516 short every year"  B) fold by decade  C) Leave as is
Owner chose: A
Changed: modules/retirement/cash-flow/view.js

Finding 3: How much to take out carried academic tags on every method, said "runs out at 95" for a plan ending at 95, and placed "Use this one" inconsistently.
Options offered: A) tags into a "Where these methods come from" fold, "lasts to the end (95)", buttons on their own line  B) Leave as is
Owner chose: A
Changed: modules/retirement/withdrawal-strategy/view.js

Finding 4: Social Security opened both people's full forms at once.
Options offered: A) one fold per person, first open, the one just saved stays open; green Saved (already there)  B) confirmations only  C) Leave as is
Owner chose: A
Changed: modules/retirement/social-security/view.js

Noted for when the builder releases it: Will the money last? shares the chart fix already; its "Left in 2085 $0 - nothing" tile and the "retire" label will be checked next pass.

## Pass 3 summary, 2026-09-16 (after Phase 4), 4 rounds
Loop re-run from the Dashboard with the seeded plan plus imported transactions. The pages reviewed
in passes 1-2 held up (an automated sweep of all 34 usable pages: 0 tap targets under 44 px, no
horizontal overflow, no render errors). Changes: Expenses back to four tiles with next-year and
one-time costs as a sentence; ended rows on Expenses and Income read "ended"; the Import flow
shows results first with the column choices folded and an app-style file button; Categorise,
Budget and Rules got the green confirmations and folded add forms. Nothing declined; nothing
filed for the builder this pass. Phase 5 (retirement) scaffolds were appearing as the pass ended;
those pages join the queue when the builder marks them usable.

## 2026-09-16  Pass 3, round 4: Rules (with rules on file)
Finding: add form open under the list; silent saves.
Options offered: A) fold behind "+ Add a rule", green Rule added / saved / removed  B) Leave as is
Owner chose: A
Changed: modules/transactions/rules/view.js
Transfers: no findings.

## 2026-09-16  Pass 3, round 3: Categorise and Budget flows
Finding: picking a category and adding an envelope saved silently; Budget's add form stayed open.
Options offered: A) green confirmations on both ("Kroger Dayton filed under Groceries (2 transactions).", "Envelope added."), Budget's form folds behind "+ Add another envelope"  B) confirmations only  C) Leave as is
Owner chose: A
Changed: modules/transactions/categorize/view.js, modules/cashflow/budget/view.js

## 2026-09-16  Pass 3, round 2: Import flow (paste, preview, import)
Finding 1: five column dropdowns came before the results although the columns were found automatically.
Options offered: A) results first; columns behind "Columns worked out for you. Change them ›", open by itself when the date or amount column is missing  B) Leave as is
Owner chose: A
Changed: modules/transactions/import/view.js

Finding 2: the browser's raw file control.
Options offered: A) "Choose the file" button with the file name beside it (like the Statement reader)  B) Leave as is
Owner chose: A
Changed: modules/transactions/import/view.js

## 2026-09-16  Pass 3 (after Phase 4), round 1: Dashboard, drawer, Expenses, Emergency fund, Goals
Dashboard, drawer, Emergency fund, Goals: no new findings.
Finding 1 (Expenses): six tiles after the builder's additions.
Options offered: A) four tiles + one sentence for next year and one-time costs  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js

Finding 2 (Expenses, Income): ended rows still showed a grey monthly amount on the right.
Options offered: A) right column says "ended" / "not yet"  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/cashflow/income/view.js

## Pass 2 summary, 2026-09-15/16 (after Phase 3; Phase 4 landed mid-pass), 10 rounds
Re-ran the loop from the Dashboard with real data in the sandbox (retired-couple seed + a bank
import). Reviewed: Dashboard, drawer, All pages, Net worth, Settings, Docs, coming-soon, dark,
desktop, Ask the plan (now usable), Statement reader (new), and the ten Phase 4 pages.
Decisions: 24 accepted, 1 alternative chosen (Net worth keeps Edit/Delete on rows), 0 declined.
Filed for the builder: F-025 (assistant names pages that do not exist), F-026 (Bills lists ended
items). New shared pieces: `.stat-link` tiles, `button:disabled` look, the drawer's "Recent" list,
the Forecast balance chart (inline SVG pattern other pages can copy).
Left for later: the next phase's pages; a real bank file has still not been tried on Import.

## 2026-09-16  Pass 2, round 10: debt pages (Pay off debts, Credit cards, What lenders see; Mortgage and Refinance empty states read fine)
Finding 1: "3 yr 10 mo", "$75/mo required", "0.4 mo", "Debt-free by 7/15/2030", "100 more a month".
Options offered: A) spell them out ("3 years 10 months", "$75 a month required", "0.4 months", "Debt-free by July 2030", "$100 more a month") + green confirmations on Save plan / Use these numbers  B) Leave as is
Owner chose: A
Changed: modules/debt/payoff/view.js, modules/debt/credit-cards/view.js, modules/debt/ratios/view.js

Finding 2: a tiny "·" in the icon box of rows without a status.
Options offered: A) empty box  B) neutral symbol  C) Leave as is
Owner chose: A
Changed: modules/debt/payoff/view.js, modules/debt/ratios/view.js

## 2026-09-16  Pass 2, round 9: cash-flow pages (Bills, Forecast, Budget, Irregular expenses, Subscriptions)
Finding 1: "$650/mo" and cents on typed amounts on Bills and Irregular expenses.
Options offered: A) "a month" under the figure, whole numbers for typed amounts (bank amounts keep cents)  B) Leave as is
Owner chose: A
Changed: modules/cashflow/recurring/view.js, modules/cashflow/sinking-funds/view.js

Finding 2: the Forecast "Day by day" chart was 90 unlabeled bars.
Options offered: A) a balance line with the lowest day marked, month labels, a red band only below zero, touch readout  B) bars + labels  C) Leave as is
Owner chose: A. Built as inline SVG (2 px accent line, soft fill, 8 px marker, range gridlines, crosshair on touch/hover); the vertical range hugs the data so a dip is visible; the start balance is the first point so the marked low matches the tile.
Changed: modules/cashflow/forecast/view.js (balanceChart)

Finding 3: "What is expected" was one 90-day block with "(typed)" on every line.
Options offered: A) grouped by month, first month open, others folded, "(typed)" dropped, bank items say "from your bank"  B) drop "(typed)" only  C) Leave as is
Owner chose: A
Changed: modules/cashflow/forecast/view.js

Budget and Subscriptions: no findings. Filed F-026 for the builder: ended items (Old mortgage payment, Sam's old salary) still appear on Bills.

## 2026-09-15  Pass 2, round 8: Statement reader (new)
Finding 1: "No CSV from the bank?", "a model that can see images", "the status pill should say PC".
Options offered: A) plain rewrite (text in the round)  B) Leave as is
Owner chose: A
Changed: modules/transactions/statements/view.js

Finding 2: the browser's raw file control; no camera shortcut on a phone.
Options offered: A) "Choose a PDF or picture" + "Take a photo" buttons with the file name beside them  B) one button  C) Leave as is
Owner chose: A
Changed: modules/transactions/statements/view.js

Finding 3: "Read the statement" looked active with no file chosen.
Options offered: A) visibly disabled until a file is picked; "Reading... this takes a minute or two for a photo" while working  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (button:disabled), modules/transactions/statements/view.js
Rule: disabled buttons look disabled (base.css does it for every button).

## 2026-09-15  Pass 2, round 7: Ask the plan (now usable)
Finding 1: answers showed raw formatting marks (**bold**, *italic*).
Options offered: A) render bold, italic, lists and paragraphs; file the made-up page names for the builder  B) strip the marks  C) Leave as is
Owner chose: A (F-025 filed: give the model the real page names)
Changed: modules/ai/assistant/view.js (formatAnswer, escaped first)

Finding 2: the intro and suggestion chips stayed above the chat after the first question.
Options offered: A) intro shrinks to one line, chips fold behind "Suggestions", newest answer scrolled into view  B) scroll only  C) Leave as is
Owner chose: A
Changed: modules/ai/assistant/view.js

## 2026-09-15  Pass 2, round 6: Docs, coming-soon page, dark mode, desktop
No new findings. Consistency fix from round 4: the dashboard's Net worth tile also says "saved today" when the last snapshot is today.
Changed: modules/overview/dashboard/view.js

## 2026-09-15  Pass 2, round 5: Settings
Finding 1: "Last changed ... Nothing saved yet" on an empty plan.
Options offered: A) "No accounts or entries yet." until there is something  B) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js

Finding 2: the access-token help sounded optional although the PC now requires one.
Options offered: A) "Your PC asks for one. On the PC, run Show-Token to see it, then type it here once." when the PC reports it requires a token  B) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js

## 2026-09-15  Pass 2, round 4: Net worth with data
Finding 1: with eight accounts, sixteen Edit/Delete buttons in a column.
Options offered: A) tap the row to edit, Delete inside the form  B) keep both buttons, smaller, right-aligned on the name line  C) Leave as is
Owner chose: B (buttons keep the 44 px height with narrow padding; balance moves to the second line)
Changed: modules/balance/net-worth/view.js, core/ui/base.css (.records .rec-actions)

Finding 2: "Save today's totals" gave no confirmation and the tile then read "+$0 since today".
Options offered: A) green "Today's totals saved." + "saved today" on the tile  B) confirmation only  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js

## 2026-09-15  Pass 2, round 3: All pages
Finding 1: rows with their own icon were indented, the rest hugged the left edge.
Options offered: A) small icon on every row (own or topic's), titles aligned  B) no row icons  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js, core/ui/base.css (.page-list .ic-sm)

Finding 2: builder/finance words in descriptions: "r/personalfinance flowchart", "DIME", "xlsx or csv or JSON", "CSV file".
Options offered: A) rewrite those (wording in the round)  B) Leave as is
Owner chose: A
Changed: purpose in modules/overview/next-best-action, insurance/life-needs, reports/export, transactions/import, transactions/statements (module.js) and docs/MODULE_CATALOG.md; npm run registry

## 2026-09-15  Pass 2, round 2: menu drawer
Finding: "Ready now" listed the first 8 ready pages in topic order; the most-used pages fell behind "All 24 ready pages".
Options offered: A) "Recent": the 8 pages opened last on this device, Dashboard always first (falls back to today's list before anything is opened)  B) fixed short list  C) Leave as is
Owner chose: A
Changed: core/app.js (nav.recent in the saved nav state; recorded in show())

## 2026-09-15  Pass 2 (after Phase 3), round 1: Dashboard with data
Finding 1: "Start here" never changed once the plan had data.
Options offered: A) after the first account: "What to do now" with Needs attention (live count), Import a bank file, Ask a question  B) hide once all steps done  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js (uses computeOf("overview/alerts"))

Finding 2: six struck-through steps stayed on screen after setup was complete.
Options offered: A) one folded line "all 6 steps done ✓"  B) hide the card  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js

Finding 3: money tiles were static; Goals said "see Goals".
Options offered: A) tiles open their pages with a chevron; Goals reads "1 reached, 2 behind"  B) wording only  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js, core/ui/base.css (.stat-link, .stat-chev)

## Session summary, 2026-09-15 (design review, 19 rounds)
Reviewed on a 390 px phone, then dark mode and 1280 px desktop: Dashboard, menu drawer, All pages,
Net worth, Settings, Docs, coming-soon pages, shell pieces, People, Emergency fund, Debts, Income,
Expenses, Goals, Assumptions, Needs attention, Ledger, Categorise, Where the money goes, Rules,
Categories, Transfers, Duplicates, Import, Income statement.

Decisions the owner made (all recorded below, newest first): 46 accepted, 1 declined (the ten-phase
list stays on the dashboard "for now, once built it won't exist"). Tester items closed: F-002,
F-004, F-005, F-006, F-008, F-011, F-016 (F-010 was solved by the Settings round). Filed for the
builder: F-012 (Ask the plan is a stub: plain wording, chat feedback), F-023 ("Savings / MMF" label).

Rules that came out of it (also in AGENTS.md "Design rules"): tables become stacked records on a
phone; big figures go through ui.stat; a page with data folds its add form behind "+ Add another
..."; every save/add/remove confirms in green and errors say what to do (kept across the shell
re-render via a module-level `pending`); technical sections are folded last; text on a filled
accent element is var(--on-accent); 44 px tap targets everywhere (verified with qa.smallTargets).

Bugs fixed on the way (not design choices): ui.form prefilled percent fields with the stored
fraction (editing an existing rate silently failed); a round-5 change of mine had stacked the
builder's .page-list rows (fixed in round 9).

Left for later: Statements (transactions/statements) once the builder finishes it; the "Ready now"
list will need revisiting when most pages are ready; Docs purposes still carry a few builder words
("r/personalfinance flowchart"); the dashboard's phase list wording lives in core/phases.js
(builder's file) if the owner ever wants it plainer.

## 2026-09-15  Categories, round 19 (phone); Rules, Transfers, Duplicates reviewed, no findings
Finding: thirty rows each saying "not used yet", plus the open add form: five screens.
Options offered: A) count only when used, add form folded behind "+ Add a category"  B) fold the form only  C) Leave as is
Owner chose: A
Changed: modules/transactions/categories/view.js

## 2026-09-15  Transactions, round 18 (Ledger, Categorise, Where the money goes; phone)
Finding 1: Ledger opened with a full screen of four stacked filters.
Options offered: A) totals first, filters folded behind a "Showing: all months · all accounts · all categories" row that stays open while a filter is set  B) filters in two rows  C) Leave as is
Owner chose: A
Changed: modules/transactions/ledger/view.js

Finding 2: uncategorised rows said it twice (pill + "Uncategorised" in the grey line).
Options offered: A) pill only  B) Leave as is
Owner chose: A
Changed: modules/transactions/ledger/view.js

Finding 3: counts as "2×" pills.
Options offered: A) "2 transactions" / "1 transaction"  B) "2 times"  C) Leave as is
Owner chose: A
Changed: modules/transactions/categorize/view.js, modules/cashflow/spending/view.js

Reviewed without findings: Import (empty state), Income statement (empty state).

## 2026-09-15  Assumptions, round 17 (phone); Needs attention reviewed, no findings
Finding 1: every field carried a paragraph of sourcing; four screens long.
Options offered: A) one plain line + "Default: 3%" per field, all sources in one fold at the end  B) fold each paragraph  C) Leave as is
Owner chose: A (plain lines live in the view's PLAIN table; compute.js sources are untouched and shown in the fold)
Changed: modules/system/assumptions/view.js

Finding 2: a "not yet" tile posing as a number and two filled buttons.
Options offered: A) review status as a notice, one filled "Save and mark as reviewed" (saving is reviewing), Reset outlined, green confirmation  B) two buttons, Save outlined  C) Leave as is
Owner chose: A
Changed: modules/system/assumptions/view.js

## 2026-09-15  Expenses and Goals, round 16 (phone)
Finding 1: the settled rules (fold the add form, "Edit ›" rows, green confirmations) had not reached these pages.
Options offered: A) both pages  B) Expenses only  C) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/goals/goals/view.js

Finding 2: "$650/mo" on every Expenses row; "needs $1,993/mo · you put in $200/mo" on Goals.
Options offered: A) same as Income: amount on top, "a month" / "one time" under it; Goals reads "needs $1,993 a month; you put in $200"  B) Leave as is
Owner chose: A
Changed: modules/cashflow/expenses/view.js, modules/goals/goals/view.js

Finding 3: "Roof fund points to an account that no longer exists." with nothing to do about it.
Options offered: A) the goal name in the warning is a tap that opens its form + "Tap it to pick another." + a "check account" pill on the row  B) pill only  C) Leave as is
Owner chose: A
Changed: modules/goals/goals/view.js

## 2026-09-15  Income, round 15 (phone)
Finding 1: the settled rules (fold the add form, "Edit ›" on rows, green confirmations) had not reached this page.
Options offered: A) all three  B) Leave as is
Owner chose: A
Changed: modules/cashflow/income/view.js

Finding 2: right-hand amounts read "$3,500/mo"; a one-time "$15,000" looked monthly.
Options offered: A) amount on top, "a month" / "one time" in small text under it, caption dropped  B) inline "a month"  C) Leave as is
Owner chose: A
Changed: modules/cashflow/income/view.js

Note: the Social Security row icon shows as the letters "US" in these screenshots because Windows has no flag emoji; phones show the flag.

## 2026-09-15  Debts, round 14 (phone)
Finding 1: an empty card said "Tap a debt above..."; rows gave no tap hint; Save showed nothing.
Options offered: A) "Edit ›" on each row, the form opens inside the list card, green "Saved X." / "Cleared X."  B) Edit + Saved only  C) Leave as is
Owner chose: A
Changed: modules/balance/liabilities/view.js

Finding 2: "$75/mo · gone by 7/15/2030".
Options offered: A) "$75 a month · paid off by July 2030"  B) spell out /mo only  C) Leave as is
Owner chose: A
Changed: modules/balance/liabilities/view.js

Bug found while verifying (not a design choice): `ui.form` prefilled percent fields with the stored fraction (0.219) instead of 21.9, so editing any existing rate failed validation silently. Fixed in core/ui/dom.js (percent fields now show x100); modules/system/assumptions/view.js stopped pre-multiplying so it does not double. Income and Goals percent fields get the fix for free.

## 2026-09-15  Emergency fund, round 13 (phone; tester F-016)
Finding 1 (F-016): the "covered" sentence quoted the target months instead of the real runway.
Options offered: A) both numbers and the amount above target  B) fix the number only  C) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

Finding 2: four money tiles came first; the fund verdict was the second card.
Options offered: A) fund card first with "26 months covered" as the headline, tiles after  B) months tile first  C) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js (scoped .fund-head style inside the page)

Finding 3: months showed one decimal.
Options offered: A) whole months; one decimal only under 2 months  B) Leave as is
Owner chose: A
Changed: modules/balance/liquidity/view.js

Noted for the builder (F-023): the account-type label "Savings / MMF" is an abbreviation on screen; labels live in net-worth compute.js.

## 2026-09-15  Desktop widths, round 12
Reviewed People and Docs at 1280 px (dashboard, All pages, Net worth, Settings were checked wide in their own rounds).
Finding 1: Docs text ran about 150 characters per line.
Options offered: A) cap text at ~78 characters, code and tables keep the full card  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (.doc > * max-width)

Finding 2: the menu's "Ready now" list grows with every finished page (18 today, heading for 150).
Options offered: A) cap at 8 + "All N ready pages ›" to All pages filtered to Ready  B) drop the list above 12 ready  C) Leave as is
Owner chose: A
Changed: core/app.js (buildNav), core/ui/base.css (.nav-more)

## 2026-09-15  Dark mode, round 11 (phone)
Reviewed dashboard, drawer, Net worth, Settings in dark mode; only one finding.
Finding: filled accent elements (buttons, next-step number, current phase, selected chip, chat bubble) were white on light blue, about 2.6:1.
Options offered: A) near-black text on the same light-blue fill in dark mode (new token --on-accent)  B) deeper blue fill with white text  C) Leave as is
Owner chose: A
Changed: core/ui/base.css (--on-accent; every `background: var(--accent)` fill uses it)
Rule: text on a filled accent element is `var(--on-accent)`, never a hard-coded #fff.

## 2026-09-15  Shell pieces, round 10 (phone)
Finding 1: the status pill said "PC" / "This device" with the meaning in a hover tooltip, 32 px tall.
Options offered: A) "Saved on PC" (green) / "Phone only" (orange) / "Sandbox", 44 px  B) height only  C) Leave as is
Owner chose: A
Changed: core/app.js (refreshStatus), core/ui/base.css (#status)

Finding 2: pills used 10-11 px text.
Options offered: A) 12 px text, 20 px tall everywhere incl. the drawer's SOON  B) Leave as is
Owner chose: A
Changed: core/ui/base.css (.pill, .nav-link .soon)

Finding 3: first load showed a bare "Loading..." and a pill saying "starting".
Options offered: A) centred icon + "Financial Planner" + "Opening your plan..." and "Connecting..." in the pill  B) reword only  C) Leave as is
Owner chose: A
Changed: index.html, core/ui/base.css (.booting)

## 2026-09-15  People, round 9 (phone; tester F-011)
Regression fixed first: round 5 moved the row layout of `.page-list li` onto the All-pages link, which stacked the builder's People rows (icon / name / Edit on separate lines). `.page-list li` is a flex row again; a row whose only child is `.row-link` hands the layout to the link.

Finding 1 (F-011): a future birth date showed "age -73".
Options offered: A) "not born yet"  B) hide the age line  C) Leave as is
Owner chose: A
Changed: modules/household/people/view.js

Finding 2: the settled rules (fold the add form once there is data; green confirmations) had not reached this page.
Options offered: A) both  B) confirmations only  C) fold only  D) Leave as is
Owner chose: A. "+ Add another person" and the open form live inside the Household card; "Bo added." / "Changes saved." / "Ana removed." / "Saved." under the tax choices.
Changed: modules/household/people/view.js

Finding 3: the "Two adults but the tax filing status is Single" warning sat at the top, the choice at the bottom.
Options offered: A) "Change it" becomes a tap that scrolls to the Taxes card  B) move Taxes above the form  C) Leave as is
Owner chose: A
Changed: modules/household/people/view.js

## 2026-09-15  Coming-soon page, round 8 (phone)
Finding 1: "Save notes" showed no confirmation (the grey "Saved." was wiped by the re-render).
Options offered: A) green "Notes saved." / "Notes cleared." kept across the refresh  B) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Finding 2: a "For the builder: starting point ..., catalog key ..." line was printed on screen.
Options offered: A) remove it (stays in catalog + README)  B) fold behind "For builders"  C) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Finding 3: the phase line quoted the whole phase blurb in builder words.
Options offered: A) "Part of Retirement. Comes in build phase 5 of 10."  B) Leave as is
Owner chose: A
Changed: core/ui/placeholder.js

Skipped: Ask the plan (ai/assistant) is a catalog stub, outside the designer's lane; wording findings filed as F-012 for the builder.

## 2026-09-15  Docs, round 7 (phone)
Finding 1: fourteen stacked buttons with file names in capitals filled the first screen.
Options offered: A) one "Which document" dropdown with plain names, "For you" first then "For builders"  B) chips in one scrolling row  C) Leave as is
Owner chose: A. Names: What the tester found, What you decided, What changed, Build phases, Phone at home and away, About this app; builders: How to edit this project, The blueprint, Module contract, Data model, Every page (module catalog), Open-source starting points, What is inside each vendored clone, Three sessions, one folder.
Changed: modules/system/docs/view.js

Finding 2: wide code boxes and tables scrolled sideways with no hint; the card title repeated the document heading.
Options offered: A) fade on the right edge while there is more + drop the duplicate title  B) drop the title only  C) Leave as is
Owner chose: A. Table cells also got a 14-character minimum so the catalog scrolls instead of wrapping into very tall rows.
Changed: modules/system/docs/view.js, core/ui/base.css (.scroll-hint, .doc td)

Finding 3: a long document ended with nothing.
Options offered: A) "Back to top" + the picker again at the end  B) "Back to top" only  C) Leave as is
Owner chose: A
Changed: modules/system/docs/view.js, core/ui/base.css (.doc-foot)

## 2026-09-15  Settings, round 6 (phone)
Finding 1: 154 page checkboxes with "default" pills in wrapping tiles, eight screens long.
Options offered: A) one fold per topic ("8 of 8 on"), pills only when a page was switched  B) one page per line, no pills  C) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js, core/ui/base.css (.fold, .folds, .toggle-row)

Finding 2: PC server and AI setup came first; Plan basics last.
Options offered: A) Plan basics, Pages, Your data, then "PC connection" and "AI assistant" folded with a one-line status  B) move Plan basics up only  C) Leave as is
Owner chose: A
Changed: modules/system/settings/view.js, core/ui/base.css (.fold-card)

Finding 3: developer wording (FROM the server, planner.properties, auth.token, Active source, Schema v1, netWorthHistory, Export plan (JSON), Reset this device's copy).
Options offered: A) plain rewrite (preview in the round)  B) three button names only  C) Leave as is
Owner chose: A. New names: PC connection / PC address / "blank = where this page came from" / "only if you set one up on the PC" / Test the connection; AI assistant / "Ollama on the PC" / "Another service (OpenAI-compatible)" / Show available models; Your data / Download a copy / Restore from a copy / Erase the copy on this device; section counts in plain names ("net-worth snapshots", "income sources").
Changed: modules/system/settings/view.js

Finding 4: saves showed bare grey text or nothing (Plan basics); errors looked like successes.
Options offered: A) green "Saved." notices everywhere, red errors that say what to do  B) Plan basics only  C) Leave as is
Owner chose: A. Because the shell re-renders after every store.update, a confirmation is kept in a module-level `pending` and shown by the next render (rule below).
Changed: modules/system/settings/view.js, core/ui/base.css (.out:empty)
Rule: every save/add/remove confirms with a green notice; errors are red and say what to do next.

## 2026-09-15  Tester items, round 5 (F-005, F-006, F-008)
F-005: menu links (40 px), the "Hide coming soon" toggle (36 px) and small row buttons (34 px) were under the 44 px rule.
Options offered: A) all three to 44 px  B) links and toggle only  C) Leave as is
Owner chose: A. The All-pages filter chips and phase dropdown (36 px) fall under the same rule and were raised too; `qa.smallTargets(44)` is now 0 on All pages with the drawer open and on Net worth.
Changed: core/ui/base.css (.nav-link, .nav-soon-toggle, button.small, .chip), modules/overview/pages/view.js (select height)

F-006: on All pages only the title word opened a page.
Options offered: A) whole row is the link  B) chevron, title-only link  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js, core/ui/base.css (.page-list .row-link)

F-008: an overdrawn asset showed as a positive amount in the accounts list.
Options offered: A) "-$500" in red like a loan  B) sign only  C) Leave as is
Owner chose: A (uses compute's countedBalance so the row and the totals agree)
Changed: modules/balance/net-worth/view.js

## 2026-09-15  Net worth, round 4 (phone; tester F-002 and F-004)
Finding 1 (F-002): the Accounts table was cut off on a phone; balance and Edit/Delete were off the right edge.
Options offered: A) stacked record per account under 720 px, table on desktop  B) keep the table with a swipe hint  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js, core/ui/base.css (.records, .only-wide / .only-narrow)
Rule: tables become stacked records on a phone (see AGENTS.md "Design rules").

Finding 2 (F-004): a huge figure split mid-digit across two lines in a stat tile.
Options offered: A) long figures step down a size and wrap only after a comma  B) wrap at commas only  C) Leave as is
Owner chose: A
Changed: core/ui/dom.js (stat), core/ui/base.css (.stat-value.long / .xlong)

Finding 3: the six-field add form stayed open under the list on every visit.
Options offered: A) fold it behind "+ Add another account" once accounts exist  B) move it below Over time  C) Leave as is
Owner chose: A (first visit with no accounts keeps the form open; Edit opens it filled in; Cancel folds it)
Changed: modules/balance/net-worth/view.js

Finding 4: "Invested for later" read "$0 pre-tax, $0 tax-free, $0 taxable" at zero.
Options offered: A) plain words at zero, $0 parts hidden otherwise  B) hide the tile until something is invested  C) Leave as is
Owner chose: A
Changed: modules/balance/net-worth/view.js (investedLine)

## 2026-09-15  All pages, round 3 (phone)
Finding 1: page descriptions were cut off after two lines with an ellipsis.
Options offered: A) full sentence  B) three lines  C) Leave as is
Owner chose: A
Changed: core/ui/base.css (.page-list .d no longer clamped; rows align to the top)

Finding 2: the count line said "4 pages across 18 topics" while searching; no result said "No pages match."
Options offered: A) "4 pages match "roth"" and a friendlier no-result card with example words  B) hide the line while searching  C) Leave as is
Owner chose: A (the count line is blank when nothing matches, so the card is the only message)
Changed: modules/overview/pages/view.js

Finding 3: planned pages carried a pill that only said "phase 9".
Options offered: A) "soon · phase 9"  B) "coming soon"  C) Leave as is
Owner chose: A
Changed: modules/overview/pages/view.js

Finding 4: every row repeated the topic's icon.
Options offered: A) icon only when the page has its own  B) smaller icons always  C) Leave as is
Owner chose: A. Rows with an own icon are indented a little more than the rest; if that ragged edge bothers the owner, option B is the fallback.
Changed: modules/overview/pages/view.js

Noted for a later wording round: some purposes still carry builder words ("r/personalfinance flowchart", an advisor's product name); purposes are in the designer's lane.

## 2026-09-15  Menu drawer, round 2 (phone)
Finding 1: searching "tax" listed topics that only mention tax in a description before the Taxes topic; a word with no match showed an empty drawer.
Options offered: A) rank page-name hits, then topic-name hits, then description hits + a "No page matches" line with a link to All pages  B) message only  C) Leave as is
Owner chose: A (ties break on topic-name match, then number of hits)
Changed: core/app.js (buildNav), core/ui/base.css (.nav-empty)

Finding 2: the "Show pages that are coming soon" checkbox sat below all 18 topics.
Options offered: A) small "Hide/Show coming soon" button on the topics header  B) checkbox above the search box  C) Leave as is
Owner chose: A. The header was shortened from "Everything, by topic" to "By topic" so both fit in the 272 px drawer; the "N of M pages ready" line stays at the bottom.
Changed: core/app.js, core/ui/base.css (.nav-section-row, .nav-soon-toggle)

Finding 3: topic rows said "2 ready" or "7 soon", hiding the size of the topic.
Options offered: A) "2 of 8 ready" when any page is ready, "7 soon" otherwise  B) ready counts only  C) Leave as is
Owner chose: A (search results keep the short "N ready"/"N soon" of the matches)
Changed: core/app.js

Finding 4: nothing visible said how to close the open drawer.
Options offered: A) the menu button turns into a cross while open  B) a Close row inside the drawer  C) Leave as is
Owner chose: A
Changed: core/app.js (setToggleIcon)

## 2026-09-15  Dashboard, round 1 (phone)
Finding 1: pages that fail to load showed a red box of developer messages with web addresses running off the phone's edge, above the plan.
Options offered: A) plain sentence + "Show details" expander  B) plain sentence only, details in console  C) Leave as is
Owner chose: A
Changed: core/app.js (broken-page notice), core/ui/base.css (.notice-details)

Finding 2: the welcome card led with a 4 % progress bar and "6 of 146 pages ready", software progress before money.
Options offered: A) hero says "Start by adding your accounts. It takes about five minutes."; bar + count move to "What is coming"  B) keep bar, drop the count  C) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js

Finding 3: "What is coming" is ten build phases with builder words, more than half the phone screen.
Options offered: A) collapse to current + next phase with "Show all"  B) one line + link  C) Leave as is
Owner chose: C, "leave as is for now, once built it won't exist". Do not re-propose.

Finding 4: the six setup steps read as plain text and the page had no filled button.
Options offered: A) chevron on every step row + one filled button "Do step N: ..." under the list  B) chevrons only  C) make the first Start-here card filled  D) Leave as is
Owner chose: A
Changed: modules/overview/dashboard/view.js (whole row is the link; short button labels kept in the view), core/ui/base.css (.steps .chev, .step-link, .steps-cta)

## 2026-09-15  Baseline before the review loop
The owner printed the first dashboard (a wall of 153 links, "$0" tiles, a status pill that
overflowed the phone screen) and asked for a layperson's design. The redesign that followed
is described in `docs/PLAN.md` section 13 and `CHANGELOG.md`. Principles the owner has
already confirmed by that review: plain words on screen, see the real page before calling
it done, fewer things per screen, phone first.
