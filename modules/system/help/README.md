# Help  (`system/help`)

**Status:** usable, phase 10
**Purpose:** How the app works, the first steps and which are done, every page with what it is for, and the questions people ask.

## Inputs
- The plan, for the first steps: `household.people` (an adult with a birth date), `accounts`, `income`,
  `expenses` or `transactions`, `debts` (a rate and a payment for every debt account), `goals`,
  `retirement.contributions`.
- From `ctx` in the view: `modules` (every page's manifest: title, purpose, status, order, aliases), `GROUPS`, and
  `features.enabled` (switched-off pages are left out).

## Outputs
`compute(plan)` -> `{ steps: [{ id, title, why, done, go }], done, total, faq }`;
`directory(manifests, groups, query)` -> `{ query, results: [page], sections: [{ id, title, icon, pages, ready }] }`.
A topic's `also` pages (core/groups.js: Debts under Debt) come first in its section too, as the menu lists them; a search
lists each page once (b2-P14, 2026-11-26). The section folds stay shut, so the first view's count does not move. Such a
section also carries `also` and `alsoReady` (how many of its pages are another topic's), and its fold counts its own pages only
("Debt 8 pages", as All pages counts them: d1-P8).

`stepsToShow(plan)` -> `{ steps: [{ ...step, none? }], done, total, all }`: the steps as the page shows them; a step with
nothing to do in this plan (`none`, the debts step with no debt) is not done and not counted. `debtAccounts(plan)`: the debts
with a balance the debts step asks about. `NONE_WHY`: the words of a step with nothing to do.

## Formulas
None with money. Search ranks with `core/search.js` `matchRank` (the drawer's search): page name or alias, then
section name, then purpose, then every word somewhere.

## Edge cases
- No debts: `startSteps`/`compute` count the debt step as done (unchanged; digests read them); the page draws
  `stepsToShow`, where it is neither ticked nor counted and says "No debts to fill in." (p13-help-done-false). A planned page shows "coming soon" and still links (its notes box).
- The page's text is the owner-facing explanation; builder details stay in the READMEs and AGENTS.md.

## Tests
`module.test.mjs`: steps on an empty plan and the family, a debt without detail, every step's page exists,
the directory's order and counts, search, the questions' plain words.

## Ideas / not yet
- A short "how to read this page" line per page, kept in each manifest as `help`.

## Can I see everything at once? (2026-11-13, opt C7)
A question under "Questions people ask", right after "How are the numbers worked out?", in two sentences: tap a row under
an answer and it opens where it is; the two ticks in System > Settings under How much to show make every "How this is
worked out" start open and most forms show all their boxes, and the plan stays the same. "Most" for the same reason as the
card (`modules/system/settings/README.md`). The question adds six words to the first view (the counts file allows 310 on
the empty plan, was 300).

## Can I try it without my numbers? (2026-11-13, gap design #20)
One question under "Questions people ask", in place of "Can I try something without changing my plan?" (which asked the
person to type `?sandbox=1` into the address). `tryAnswer(on)` in `compute.js` gives the words, one set per case:
- the person's own plan is on screen: yes, pick a pretend family below; it is kept apart; "scroll to the top and tap Leave" comes back (the line
  with Leave scrolls away with the page, so "at the top" alone pointed at nothing on screen), and what was changed
  there is then forgotten;
  and the pointer to the What-if scenarios pages for one change on their own numbers;
- a pretend family is on screen (`ctx.store.demo()`): "You are doing that now: this is a pretend couple, not your plan",
  pick another, or scroll to the top and tap Leave; changes are forgotten on leaving.
Under the answer the view draws three plain links (`.chip`, none filled): "A family with children", "A couple near
retirement", "Someone starting out"; the one on screen says "(open now)". Each opens the app again with
`?sandbox=1&demo=<name>` at the Dashboard (`core/demo/names.js` `demoHref`), so this page's plan is never touched. How the
pretend families are kept apart from the plan, their sources and the date formulas: `core/demo/README.md`.
No money formula. The question is one word shorter than the one it replaces, so the first view's count does not rise.
Tests: `module.test.mjs` (both sentence cases, the three choices), `tests/demo.test.mjs` (everything else).


## Where the plan is kept (p13-where-kept, usability batch ui, track i1, 2026-11-30)
One sentence says where the plan is kept, in `where.js` (pure), and Help, Backups and Settings all say it from there:
"This device keeps your plan." while no computer keeps it (`ctx.live.pc` false: the web address on a phone, or the computer
not answering), "Your own computer keeps your plan; this device keeps a copy." while one does (the computer's plan file;
every change is also kept in this browser as a working copy, core/store.js). The first card reads "Your whole financial plan
in one place. <sentence> Each page answers ..." (it said "kept on your own computer" on every device). "Where is my plan
kept?" starts with the sentence (`whereAnswer(pc)`), in the build view too: with no computer "It is kept in this browser
only, so another browser or phone does not see it." and the Download a copy line; with one, "Phones and laptops at home open
that same plan through your computer." Never "a second copy" on a device the computer does not keep the plan for: a computer
running the app on its own keeps a different plan. Five words with no computer, because Settings' empty first view is at its
allowed count. Tests: `tests/ui-i1-where-kept.test.mjs`.

## Simple first (p13-help-redesign, usability batch uk, track k5, 2026-12-06)
The first view is the question: a card "Help" with one sentence ("Pick a question below, or type what you want to do."),
where the plan is kept (`whereKept`, unchanged) and the search box, whose matches show right under it; then "Questions
people ask", each a row that opens its answer in place (a button with `aria-expanded`; the answer is `hidden="until-found"`,
so the browser's find-in-page still reaches it and opens it). The topics and their pages are one quiet tap away in one part
of `core/ui/more.js` (kind "item", its own name "Every page, by topic", status "N topics", built when opened); each topic is a
row that opens to its pages with "N pages" ("R of N ready" in the build view). The first steps come last: "First steps: D of
T done", numbered among the counted steps, a dash for a step with nothing to do; all done is the one line "Your plan has the
basics: every first step is done." Opening anything writes nothing (the S11 test). A topic's count is the number of pages on
this phone that are switched on: the number Settings' Pages gives as "N of M on" (settings/compute.js `topicPages`).
The old hero ("How this app works", "Numbers come from formulas, never from the AI") is gone; Methods says how numbers are
worked out.

## One slip forgiven (j8-typo-search, usability batch vc, track c1, 2026-11-26)
The search on the first card is the one the menu uses (`core/search.js`). When a query matches no page, `directory()` asks
`respell()`: each meaningful word of five letters or more that no page uses (nor its stem) becomes the nearest word the pages
use, allowing 1 edit for 5 to 7 letters and 2 edits for 8 or more (an edit inserts, deletes or changes a letter, or swaps two
neighbouring letters); a tie goes to the word more pages use, then A to Z. The word list (`spellWords`) is the words of four
letters or more, never a stop word, of every switched-on page's title, its manifest aliases, its PLAIN phrases and its topic
name; purposes are left out. It runs only when nothing matches, and only when the corrected words do match a page. Then the
result also carries `typed` and `meant` (the fields exist only then), the pages are those for the corrected words in the same
ranking, and the view draws one muted line above the count: "No page matches “retirment”. Showing pages for “retirement”."
(`respellLine`, the sentence the menu and All pages show too). Three letters ("zzz") are never respelled; Help's own
no-hit sentence is unchanged. Source: the optimal string alignment distance (a restricted Damerau-Levenshtein distance), a
textbook formula; no code copied. Tests: `module.test.mjs`, `tests/vc-c1-search-respell.test.mjs`.
New phrases in `core/search.js` PLAIN for Help: "how do I use this", "how does this work", "how does this app work",
"instructions", "I'm lost" (`tests/vc-c1-search-phrases.test.mjs`).
