# b2 the shell: builder's log (claude-b)

Worktree uxb/ub/b2/wt from 43cb4f0. Scripts in uxb/ub/b2/s (lib.mjs, f25b.mjs ...). Shots in uxb/ub/b2/shots.

## Item 1 j2-F25 (commit 7365a01)
Reproduced with j2's own typed-in family (uxr/r1/j2/st29.json), real touch taps (s/f25b.mjs):
before: Income remove 720 ms EMPTY at scrollY 1140 (min-height 1927) then 138; Expenses add 890 ms at old place;
Expenses remove 700 ms EMPTY, then lands at 635 where the "removed" line never shows; Net worth add 126 ms (fine).
after: Income remove 105 ms (notice on screen); Expenses add 127 ms (row on screen); Expenses remove 144 ms (notice
under the top bar); Net worth add 116 ms. Net worth Delete (its own per-row button, page long, not short) unchanged
both before and after: the notice is above the list, the bottom note says it (Net worth belongs to batch ua).
Also: an earlier save's bottom note is removed once this save's own line is readable (seen: "Piano lessons added." over
the list after the remove).
Checks: tests/place.test.mjs + ways-back 60/60; tests/ub-b2-shell.test.mjs 3/3.

## Item 2 j1-search-rank + j2-F41 (commit af72ec3)
Reproduced (s/search.mjs on base, shots/search-before.txt): "debt" -> Pay off debts 9th; "car loan" -> Renovation,
Rental analysis, Vehicle; "died", "widow", "am i ok", "large print" -> nothing; "spend" -> Expenses 6th.
After: Best matches (core/search.js bestMatches, PATH_PAGES; buildNav draws it with a "By topic" heading under it).
Tests: ub-b2 7/7; search, search-words, pages, help module tests 30/30.

## Item 3 j2-F20 (commit 31ad389)
groups.js also: ["balance/liabilities"] on Debt; topic renamed "What you own and owe" (wraps to two lines in the
272 px drawer at 390 px: accepted). Debt topic now 9 pages, Debts first.

## Item 4 p2 way-on to itself + p1-28 (commit 2d418e2)
freelancer on Expenses: was a link to itself; now "You are on the next step of your plan: enter what goes out." (wraps).
Empty plan: Monthly check-in, Next best action, Plan health score, Our guesses for you: the row is hidden (their own
filled button goes to #/overview/setup). Not mine: How am I doing ("People") and Life timeline ("Add the people in your
household") still have a different start of their own plus the shell's "Set up my plan ›": their buttons are the pages'.

## Item 5 j2-F26 (commit 50a749d)
Hooked store.takeSettled in the browser: Income add moved overview/setup:ss (page retirement/social-security),
Expenses add moved overview/setup:retireSpend: neither on the page saved, so nothing is said now. docs/CONVENTIONS.md
line updated in the same commit. New file core/shell-words.js.

## Items 6, 7, 8 (commit b29b779 after autosquash; README section in it)
Before (s/steps.mjs, family): strip card 248 px (month), 199 (debts), 234 (protect), 212 (retire); top bar "Expenses",
"Pay off debts", "Life insurance needs", "Will the money last?"; foot "Step 2 of 8 · See what's left each month".
After: strip 76 px with "Done? Go to Next ↓", 30 px without; top bar and foot say the step name; page starts at 154 (was
332). F46 (s/f46.mjs): with the add form open, filled = Add expense only (was Add expense + Next); back to Next filled
after Cancel. Toast (320 px, debts): "Tap Save plan to keep this payoff order." at top 64 px, gone after 6 s (was the
whole ask + OK at the bottom, still there after 6 s). qa/flows/path-walk.js selector follows the strip (one line).
first-view-node for cashflow/expenses, debt/payoff, balance/liquidity, insurance/life-needs: equal before/after
(the frame is not counted there).

## Item 9 j2-F40 (commit 2055390)
s/f40.mjs: before, Your debts and the Dashboard opened with no notice; after: "Piano lessons ($90) on Your month was not
added." with "Go back and add it ›" / "Let it go"; Go back -> Expenses with "Piano lessons" and 90 back in the boxes.
Note: two quick taps on Next within ~1 s are swallowed by the tap guard (core/taps.js) after the step's red warning: not
new, the same before.

## Item 10 j3-09 (commit 41bdece)
s/j309.mjs (Pat and Lee, Retirement settings, $3,350): before the notice sat at 23..139 under the 56 px bar and the
bottom note repeated the whole sentence; after the notice is at 68..184 and there is no bottom note. At Largest the
notice was scrolled entirely above the screen (page's own scroll): the full bottom note stays (correct: not on screen).

## Item 11 j4-01 (commit ed1a643)
Menu row under Hide amounts; tapping Largest: data-text="largest", planner.look.sandbox {"fmt":1,"text":"largest"},
pressed state moves, the screen reader hears Settings' own words. Not at the foot of the menu (decision: the 2026-11-13
log moved the hide row to the top for this reason).

## Item 3 follow-up (commit 9b13871)
"What you own and owe" raised tests/first-view.known.json counts (Settings 202 > 200 on the empty plan, Help 311 > 310):
renamed "Own and owe" (3 words, as before); both counts back to their entries.

## Final checks (worktree at 9b13871)
- node --test --test-concurrency=2 on the 44 test files that read or import core/app.js, core/search.js, core/place.js,
  core/groups.js, core/shell-words.js, guide/frame.js, guide/compute.js or qa/flows/path-walk.js, plus
  tests/first-view/*.test.mjs, tests/more, modules, wording*, static-host: 1702 tests, 1689 pass, 0 fail (13 todo, claude-a's
  lane wording slips, as before). (First run: 2 fails, Settings and Help over their first-view counts by 2 and 1 words
  from "What you own and owe": renamed "Own and owe", now equal.)
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- No compute.js in the diff (git diff --name-only 43cb4f0..HEAD). first-view-node equal before/after for the step pages
  and for Settings/Help.
- Look pass (s/look.mjs): 15 pages x family and empty plan at 390 px light; Income, Expenses step, Debts step, Net worth
  dark and 320 px; the same four at Largest (Ruth); hidden amounts on Expenses step and Dashboard: no page error, no
  sideways scroll. Read: Expenses step light/dark/Largest, Debts step 320, Retirement step, empty Monthly check-in, menu
  top at 390 and at 320 + Largest, search results, toast at 320, F25 and F40 screens.
- Walk (s/walk.mjs): Expenses step open, reload (title and strip back), Next, Back (place kept), Forward, off the path.

## Not done
- Batch ua's files: the scroll-margin under the top bar for every .notice (j3-09's second half) is core/ui/base.css's; the
  text-size row's small style is scoped in core/app.js (.nav-text) and could move to base.css; Net worth's own Delete
  button (j2-F24) keeps its notice above the list (balance/net-worth is ua's).
- p1-28 on How am I doing ("People") and Life timeline ("Add the people in your household"): their own first button goes
  elsewhere than "Set up my plan", so the shell's row stays; making them one start is those pages' change (overview/
  benchmarks, overview/timeline views).
- j2-F31's "the sentence becomes the answer card's own first line": the pages' own answer cards are not this track's; the
  step's instruction now lives in the bottom card's state line.
- docs/DESIGN_LOG.md entries: written to uxb/ub/b2/design-log.md for the lead.
