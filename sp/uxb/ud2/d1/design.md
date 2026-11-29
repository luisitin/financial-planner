# ud/d1 design: the way on, and four leftovers of the shell

Base c4e226f. Worktree uxb/ud/d1/wt. Ports 9740-9748 (mine), 9749 base copy.

## 1+2+3 The way on (p6-next-sibling, p7-way-on-generic, p8-next-leaves-retirement, p9-next-island, p11-path-next-wrong, p12-05, p13-continue-wording, p5-nowhere-next, p1-28)
Now: a page that is not shown as a step ends with "Continue your plan: step 2 of 8 ›" (or "Continue your plan: Set your first goal ›",
"See your plan ›"), whatever the page.
After (pages not shown as a step; steps of the path, Next result, the review/quick modes keep their own words):
- middle of a topic: "Next in Investments: Allocation ›" -> the next page of the same topic folder, in the manifests' `order`
  (stable, as the menu sorts it), skipping pages that are off, placeholders, not offered to this household (offKeys), the
  resting pages (Dashboard, Get started, Quick answers, Step by step, Set up my plan, Your plan) and the page itself.
  The name is the page's own title (one name everywhere, as the menu says it; renaming titles is not this track's).
- Import with lines waiting: "Next: sort the 12 waiting ›" -> Categorize (only when Categorize is offered).
- the last page of a topic: "Back to your plan: Your month ›" (the next step's own name, its step address) while the path is
  unfinished; "Back to your plan ›" (Your plan) once it is done; the first step under way keeps the Dashboard's words without
  their "Continue your plan:" ("Back to your plan: Set your first goal ›", "Back to your plan: question 3 of 7 ›").
- the page is the path's next step reached another way: unchanged ("This is step 2 of 8 of your plan ›": it is a step).
- empty plan (nothing started): a topic's page chains to the next sibling that can show something on an empty plan (a page
  none of whose `needs` is a list the plan keeps, such as Settings, Assumptions, How we work out the answers; or one of whose
  lists holds something); otherwise the one start ("Set up my plan ›"). The row stays hidden while the page's own filled
  button goes to the same address (frame.js sameWay, kept).
Files: modules/overview/guide/compute.js (topicNext, continueFor(topic), barFor param `topic`), frame.js (builds the topic
list from ctx.modules: key, title, order, needs; passes the topic title).
Tests pinning today: guide/module.test.mjs lines 660-677 ("Continue your plan: step N of M ›", "See your plan ›"),
ub-b2-shell wayOn (unchanged). New: tests/ud-d1-way-on.test.mjs.
Proof nothing else moved: no compute() output changes (guide's compute() does not return barFor); the invariance test runs
every page's compute over qa households against the base copy for the touched computes (guide compute()).

## 4 Look: twenty pages x eight topics x four households, table in build.md.

## 5 b2-N1 moved guess never said
Now: a page that rewrites its own guess in the same save (Debts: rate 29.9 -> 9.9 moves our payment guess $70 -> $40) says
nothing about it: settle's `changed` is empty because the page wrote the guess itself.
After: core/app.js keeps the guess ledger as it was before each update and adds to `moved` every entry whose path and key
stayed and whose figure changed (pure `ledgerMoves(before, after)` in core/shell-words.js), next to settle's own changes,
once per path. The green line then reads "... Our guess for credit card payment went from $70 a month to $40 a month."
Tests: tests/ud-d1-way-on.test.mjs (ledgerMoves), a walk on Debts.

## 6 b2-P14 Debts on All pages and in Help under Debt
Now: Debt lists Debts first in the menu only. After: All pages and Help list it under Debt too (groups.js `also`), with
the words dropped elsewhere on the same first view so the counts do not rise. Files: modules/overview/pages/view.js,
modules/system/help/**.

## 7 Three small ones
- b2-P15: step name "The yearly amount the law requires" -> "Required withdrawals" (the page's own title; two words, one
  line at 320 px Largest) in journeys.js, guide/compute.js RESULT_ROWS, core/search.js PLAIN keeps the old phrase as a search
  phrase plus the new one.
- b2-G3: two pages titled "Emergency fund": every menu row of a title that two offered pages share says what it is:
  "Emergency fund · how long it lasts" (Own and owe), "Emergency fund · your goal" (Goals); core/search.js TWIN words,
  core/app.js link().
- p4-notsaved-no-save: a box or form put back after a reload whose card has no saving button (a what-if) says "Still here
  from last time." with "Clear it" (core/place.js), not "Not saved yet. Undo my typing".
