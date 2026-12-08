# All pages  (`overview/pages`)

**Status:** usable
**Purpose:** the searchable directory of every page: the topics first, then one topic's pages with each page's one-line purpose and whether the owner has left notes on it; in the build view also filterable by ready / coming soon / build phase.

## Inputs
`plan.pageNotes` (to flag pages with notes); the module list from `ctx.modules`; route
`#/overview/pages/<filter>` where filter is `topic-<group id>`, or in the build view `ready`, `soon` or `phase-<n>`.

## Outputs
`noted`: set of page keys that carry notes. `compute.js` also exports two pure helpers for the view (no other reader):
- `topicRows(pages, groups, selfKey = "overview/pages", isReady = () => true)` -> `[{ id, icon, title, count, ready, like }]`,
  one per topic with at least one of the offered `pages`, in `groups` order. `count` is the topic's own pages (a page another
  topic lists first through `groups[].also` is counted in its own topic only, as Help and the menu count it); `ready` how many
  of them `isReady` passes; `like` the first three titles in the order the topic's screen lists them (`also` pages that are
  ready first, then manifest `order`), leaving out `selfKey`. Debt: `{ count: 8, like: ["Debts", "Pay off debts", "Mortgage"] }`.
- `andList(xs)`: "A", "A and B", "A, B and C".

## Two screens (vc-c2, 2026-11-26: review p1-pages-wall, j8-all-pages-long, j8-typo-search)
The page was one wall of every page with its sentence (about 17,600 px, 3,970 words on a phone). Now:
- **The topics** (`#/overview/pages`, no word typed, filter "All"): the first card holds the box under the label "Find a page"
  (placeholder "e.g. mortgage, Roth", `aria-label` "Search pages", which qa/flows/search-nav.js finds) and the head
  "`${shown} pages.`", where `shown` is the sum of `topicRows` counts (the pages the same ctx offers). Then one card
  "By topic": a row-link per topic to `#/overview/pages/topic-<id>`, the topic's icon, its title, and
  "8 pages, like Debts, Pay off debts and Mortgage" (build view: "8 of 8 ready, like ..."). About 220 words.
- **One topic** (`#/overview/pages/topic-<id>`; an unknown id draws the topics): a quiet "‹ All topics" link (44 px), the same
  first card with the head "💳 Debt: 8 pages.", then the topic's card exactly as the one long list drew it (`also` rows first
  with their short line, every page with its full sentence, the "your notes" pill), and at the foot "Next topic: Goals ›"
  (the next topic with pages; after the last, "‹ All topics"). Opening a topic is a new address, so Back returns to the
  topics; nothing is written to the plan.
- **A word typed**, on either screen, searches every page as before ("Best match", the topic cards, "N pages match “...”.",
  `?q=` in the address). The build view's "Ready now", "Coming soon" and phase filters still list flat by topic.
- **One slip forgiven**: when nothing matches, `core/search.js` `respell(offered pages, word, { groupTitle })` (no `ignore`:
  this page's matcher has none) looks for the word the pages use; on a fix the list is drawn for `fix.query` under
  `respellLine(fix)` and the count ("No page matches “retirment”. Showing pages for “retirement”. 35 pages match
  “retirement”."). With no fix the owner's card stays: "No page matches “zzqx”. Try another word, like mortgage, Roth or budget."
  Not built: descriptions cut to one line (the owner chose full sentences, 2026-09-15).

## Formulas
None.

## Edge cases
Disabled pages (feature toggles) are hidden. Unknown phase counts as 10.

## Tests
`module.test.mjs`: noted set; `topicRows` with the real manifests and GROUPS (Debt's `like`, counts add up, `also` order) and
`andList`. `tests/vc-c2-all-pages-topics.test.mjs`: both screens drawn for every household, the Debt row's words, under 300
words, Next topic, an unknown topic, "retirment" and "zzqx", no writes.

## Ideas / not yet
- Sort by "most useful next" once alerts exist.
- Show each page's README inline.

## Search kept (stress test 2026-11-11, x-2)
The search rides in the address (`?q=`), so Back returns to the same word and results; pages named for the word are
listed first under "Best match" (up to four).

Wave 1 (2026-11-11, track "taps"): "Best match" is the pages whose `core/search.js` `matchScore` is under 1 (the page's
name or one of its phrases holds the word as whole words, never inside another word: "car" is not Medicare), closest
first ("budget": Budget, then Expenses). The word is written into the address 400 ms after typing rests, when the box
is left (`change`) and at once when a result is tapped (Safari allows 100 address changes in 30 seconds; one per key
could use them up and break Back with the menu open). Leaving the page clears a word still waiting (the cleanup).
