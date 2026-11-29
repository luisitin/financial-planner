# ud/d3 fix round (claude-b), 2026-11-29

Worktree: uxb/ud/d3/wt, rebased on c4e226f with every fix squashed (`--fixup` + autosquash) into the commit it belongs to. Commit messages, trailers and CHANGELOG lines are unchanged.
Final commits, oldest first: c47e32b 5d9b7eb 24427f6 71301b3 1aa9220 5cd147b e7212d3 faf6ea8 a12cb52 76653cb 2efd19b
Browser checks: fix/run.mjs on port 9762 (stopped by its pid); shots in fix/shots/ (new-nba-*, new-mr-*, new-q-*, new-b-*, new-g-*, new-a-*, new-t-*); j2.out has the texts.

| id | result | what / why |
|----|--------|------------|
| d3-G1 | fixed | tests/ud-d3-words-back.mjs puts the track's changed words back (Timeline goal detail, two Needs attention set-up details, the check-in's step titles and lines) before the digests in one-answer-invariance, worked-balance-invariance and categories "#16 invariance"; net-worth #35's file list gains monthly-review/compute.js, with its reason. All four files: 184 pass, 0 fail. No digest was rewritten. |
| d3-P1 / d3-G2 | fixed | Goals, Goal prioritizer, Pay off debts, AI critic and Contributions name the page by its registry title; Goals' waiting row reads "saving starts in December, once the emergency fund has one month in it"; the NBA manifest keeps "next best action" as an alias (All pages: "1 page matches 'next best'"). Test: no view.js outside the page quotes "Next best action". Health score's copy: not mine (see below). |
| d3-P2 | fixed | stepLine(): the life-insurance row is the step's own title ("No life insurance on Jordan: Child 1 and Child 2 would need up to about $338,000"); otherwise the first sentence, or its first clause, or nothing; test over every invented household: no row line over 20 words or two amounts. |
| d3-P3 | fixed | The check-in's net-worth row is a button that saves in place while it is to do ("Today's totals: $287,100. Tap to save them."); Housekeeping's "Save today's totals" opens Net worth with at=history (the Over time card, where its button is). |
| d3-P4 | fixed | After the save: "Everything to do is done. 2 things are worth a look, then finish the check-in below." ("check-in" unbreakable); the hero's filled button is "Check the goals ›"; Finish is outlined; with nothing left the finish card sits under the hero. |
| d3-P5 | fixed | Every month on the page in monthWord ("October"; the year only when not this year): finished line, next check-in, "Do the October check-in instead", reopen lines, history; the step pages' back link uses frame.js reviewName(). The green line's date is the row's style ("Saved: $287,100 on 11/29/2026."). |
| d3-P6 | fixed | While the hero's own step is the wait, the card under the order says only the other guess: "Jo's pay is our guess too, and it changes what is left each month the most. Type Jo's pay ›"; no outlined "Type what you spend ›", no repeat of the hero's sentence. guess-verdicts test changed on purpose. |
| d3-P7 | fixed | No numerals on The order: tick (done), filled dot (now), open dot (then/later), amber dot (check), dashed green (under way). |
| d3-P8 | fixed | Bottom card: "✓ Looked over on Nov 29." beside where the button was; the button comes back (with "we have filled in more since") once a guess's `at` is newer than the look (newerGuess). |
| d3-P9 | fixed | No grey line over an answer that is not good news; the answer paragraph takes the focus and is announced (browser: focus on "P:Probably not. ..."). |
| d3-P10 | fixed | "thirty-year periods" (yearsInWords, 1 to 99). |
| d3-P11 | fixed | Hero and pills in one set of words: "fix now", "check", "can wait"; set-up rows "to set up" and counted apart ("1 to set up"). ("for when you have time" was dropped: as pill text it pushed the family's first-view words to 274, over the 270 entry.) |
| d3-P12 | fixed | "About 1.8 times what a typical household your age has ($155,600): half have less, half more."; "Nothing in retirement accounts yet. The guideline at 24 is about 0.3 times a year's pay ($48,000)."; the bar's labels are text under the bar in var(--fs-sm) (grow with Largest; shot new-b-sam-320-largest). Done in the view (plainSentence) so the compute and the sweep-x3 digests stay as they are. |
| d3-P13 | partly | One emphasis: the recap's question now reads as the other list's titles, the answer bold under it. Five answers still show all five: first: 2 gave "3 more answers" but a third part outside the parts card (first-view S2 failure for family and renterDebt); recorded in the design log. |
| d3-P14 | fixed | "The app works without one; ..." |
| d3-P15 | partly | A publisher's name is no longer repeated under its own tables (compared with the row's org). The status stays "18 publishers" (true: 13 rows plus 5 inside "Others"); "13 publishers and 5 others" is 26 characters and fails S3 (20 at most). |
| d3-P16 | fixed | The pill is a block of its own, flush left (scoped .nb-pill); Ruth: "... debt handled, and your tax-saving retirement accounts are full." |
| d3-P17 | fixed | Timeline: a goal row whose sentence carries "by <date>" draws no date line. |
| d3-G3 | fixed | Entries lowered: benchmarks 250/23 to 210/15; monthly-review (199, within the 200 budget) and NBA figs (7, within 8) removed. alerts now 267 (entry 270, not raised; it was 269 with the track's longer setup sentences and pills); timeline 978 (was 981 at base). |
| d3-G4 | not changed | The top bar clamps titles to two lines by design (base.css #page-title, -webkit-line-clamp: 2); the brief names the title "What to do with spare money". |

## Tests changed on purpose (pinned words)
- next-best-action module.test (order row text: no numerals, life-insurance row's title), guess-verdicts (P6 line, no duplicate), quick module.test (thirty-/twenty-five-/one-year; no grey line), benchmarks module.test and wording-left ("Typical household", "Aim" capitalised as labels), alerts module.test (ctx.go source now adds at=history), goals module.test (no "(Next best action)"), ud-d3-overview (lede and pill words).

## Checks
- module tests of every changed module and every importer (25 files found by grep + goals, prioritizer, payoff, critic, contributions, guide, health-score, plan): all pass.
- tests/one-answer-invariance, worked-balance-invariance, net-worth, categories: 184 pass, 0 fail.
- first-view*, first-view/*, more, modules, wording*, static-host + ud-d3-overview + alerts/guesses/quick: 627 pass, 0 fail, 12 todo (claude-a's lane).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.

## Not done
- Plan health score's "when its turn comes on Next best action" (modules/overview/health-score/compute.js:194): another track's file.
- The check-in's "Look at what needs attention" step still says "1 to fix, 3 to check, 2 to do" (monthly-review compute words; changing it moves more digests; left for the words pass).
- Hand-written <details> in alerts (Fine for now, Housekeeping) and guesses: outside these findings.
