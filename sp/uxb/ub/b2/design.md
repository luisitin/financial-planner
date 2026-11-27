# b2 the shell: design (claude-b, 2026-11-27)

Worktree: uxb/ub/b2/wt (detached at 43cb4f0). Before-app: uxb/ua/base on port 9949; mine on 9940.
Files I hold: core/app.js, core/search.js, core/place.js, core/groups.js, core/ui/undo.js, modules/overview/guide/frame.js,
modules/overview/guide/compute.js (I leave compute.js alone: no compute.js in the diff), and the tests that pin them.
One new file (smallest additive): core/shell-words.js, the pure words and decisions of the shell (testable in Node;
app.js runs boot on import and cannot be imported by a test). New test file: tests/ub-b2-shell.test.mjs.
Proof nothing else moved: no compute.js in the diff (git diff --stat), first-view counts before/after for the pages
touched by the frame, the guide/search/look/place/ways-back tests, and twelve pages looked at before and after.

## 1. j2-F25 blank screen after Add / Remove (REPRODUCED)
Now: typed family (j2 st29), Income > edit > Remove: scroll 1140, #content min-height 1927 px, the screen is empty gray for
~720 ms (j2 saw ~5 s with a real finger: the room waits for the lift), then jumps to 138. Expenses Remove: 700 ms empty,
then the place lands at 635 where the "removed" line is not on screen at all (it never shows). Expenses Add: 900 ms
at the old place before the new row comes.
After: place.afterSave measures the page's own height at once (room taken off for the measurement). When the place to
stand on is past the page's end (the redrawn page is shorter than where the person stands), the room goes at once and
the screen moves so that the changed row (a list row that was not there before: the one added or saved) sits 12 px under
the top bar, with this save's green line just above it when both fit; after a remove (no new row), this save's green line
(where the list is) sits under the top bar. A page still working out its answer keeps the old hold. A page long enough
for the place keeps today's behaviour exactly (the thing tapped stays under the thumb).
Files: core/place.js (before(): rows and notices drawn; afterSave(): the short-page case). Tests: tests/place.test.mjs
pins hold/afterSave only through a stub DOM: check it still passes; new pure helper `shortAfterSave` tested in
tests/ub-b2-shell.test.mjs. Proof: kit timing tap -> changed row on screen, before/after, Income/Expenses/Net worth.

## 2. j1-search-rank + j2-F41 (REPRODUCED by unit: "debt" puts Pay off debts 9th; "car loan" finds no debt page)
After: while a word is typed the menu first draws "Best matches": up to five pages whose own title holds the word
(matchScore level 0 by title, never by an alias alone... aliases count too when the title does not: see below), the
path's pages first (Your plan, Dashboard, the step pages), then the topics as today (design log 2026-09-15 ranking kept
inside the topics). Words people type added to core/search.js PLAIN: balance/liabilities and debt/payoff: car loan,
my debts, what I owe, credit card debt, loans, owe; insurance/life-needs: died, die, death, widow, widowed, if my
partner died, if my husband died, if my wife died; goals/house: move house, moving house, bigger house, bigger home,
moving; system/settings: bigger text, text size, font, large print, big print, hard to read, letters, zoom, dark mode;
overview/dashboard and overview/plan: am I ok, how am I doing; cashflow/expenses: spend, spending.
Best matches = pages with matchScore < 1 (named: own title or a phrase), sorted: title holds the word first, then
the path's pages, then score. Files: core/app.js buildNav, core/search.js (PLAIN, a pure `bestMatches`).
Tests: tests/search.test.mjs and search-words.test.mjs pin ranking: run; new tests for bestMatches + phrases.

## 3. j2-F20 the topic Debt does not list Debts (REAL)
After: core/groups.js gains `also: ["balance/liabilities"]` on the Debt topic; buildNav lists those first in that
topic (the page stays in its own topic too). The topic "Assets and debts" becomes "What you own and owe" (rule 14;
docs/DESIGN_LOG.md never named it). Tests: grep "Assets and debts" in tests: none pin it. MODULE_CATALOG / docs may
name the topic: checked, left (they name groups by id).

## 4. p2-way-on-links-to-itself + p1-28 (REAL, reproduced on the freelancer's Expenses and empty pages)
After: the quiet way-on row is never a link to the page it sits on: it reads "You are on the next step of your plan."
with no arrow (a plain line), and it is not drawn at all when the page's own filled button goes to the same address
(empty Overview pages: "Set up my plan ›" once). Files: frame.js contRow (+ shell-words `sameAddress`).

## 5. j2-F26 "1 of our guesses moved with it." (REAL)
After: the save's green line names a guess shown on this page (its estimator's `page` is this page) with its old and
new figure: "Our guess for groceries a month went from $620 to $640." (money / month / year / total / rate / percent
units only); a guess shown elsewhere is not mentioned (Our guesses for you carries it). Files: core/app.js,
core/shell-words.js `movedWords`. Tests: new.

## 6. j2-F31, j1-step-names, p1-23, j2-F32 (REAL)
Now: path bar card 210-250 px: "Your plan · Step 2 of 8", track, "Your month. Read what is left ... at the top ...",
"You can leave any time...", "Show me where" and "Done? Go to Next ↓" on two baselines. Foot card: "Step 2 of 8 · See
what's left each month". Top bar: "Expenses".
After: one slim strip (no card): "Step 2 of 8 · Your month" on the first line with the track under it, and one row of
two text links on one baseline only when one is needed ("Show me where" left, "Go to Next ↓" right); about 64 px
without links. The foot card's heading: "Step 2 of 8 · Your month"; its line says what to do (as now); step 2 adds
"You can leave any time. Your place is saved." there. The top bar and the tab title read "Your month" while the page
is shown as a step (frame returns `title`; app.js uses it). Files: frame.js pathMode, app.js show.
Tests pinning: guide module.test "the path's bar has no Next..." (Done? Go to Next -> keeps "Go to Next"), "Your
plan ·" none. The words test (banned words) still runs over pathMode.

## 7. j2-F46 two filled buttons on a step with its form open (REAL)
After: Next is outlined while the page shows an open form with its own submit button (a drawn `form` with a submit
button, not in a shut fold), filled again when it closes (a MutationObserver on the page, like Show me where).

## 8. j1-guide-toast (REAL)
After: "Show me where" scrolls and rings as now; the note says only what to do there, from a per-step string of at most
12 words (month: "These are your bills. Tap one marked our guess to type yours."; debts: "Tap Save plan to keep this
order."; home: "Type your own figures here, then tap Work it out."). It sits under the top bar (never at the bottom),
has no OK button, and leaves after 5 s or at the person's first scroll, tap or key. A step with no string: no note.

## 9. j2-F40 leaving with a half-typed add form (REAL)
After: leaving a page forward (Next, Continue your plan, a menu pick, any new address) with a typed form not saved:
the next page opens with one amber line at its top: "Piano lessons ($90) on Your month was not added." + "Go back and
add it ›" (the phone's Back when that page is just behind; the typing is put back there as today) and "Let it go"
(forgets that typing). Back/Forward/reload never show it. Files: place.js `unsavedOn(key)`, `forgetPage(key)`;
app.js show(); shell-words `leftWords`.

## 10. j3-09 the same long sentence twice after a Save (REAL at Largest text)
After: when this save's notice is partly on screen (its first line under the top bar), the shell nudges it to 12 px
under the bar when it fits; if a notice is still only partly readable, the bottom note says only "Saved." (one line);
a notice not on screen at all keeps the full sentence below. The scroll-margin part is base.css's (not mine): not done.

## 11. j4-01 larger text five taps away (REAL)
docs/DESIGN_LOG.md does not forbid a menu row. After: right under "Hide amounts", one quiet row "Aa Text size" with three
small choices "Usual · Larger · Largest" (the Settings chip names, so one name everywhere; the task's "Normal · Large"
would be a second set of names), the chosen one marked; a tap sets the same device setting as Settings > Screen and says
the same green words. Search: "bigger text", "font", "large print" find Settings (item 2). Kept beside Hide amounts and
not at the menu's foot: the foot is 1,400 px down (the reason the hide row moved to the top in 2026-11-13).
