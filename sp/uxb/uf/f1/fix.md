# uf / f1 fix round (critics' findings on items 1 to 5 and the extras)

Worktree .../uxb/uf/f1/wt, on top of b6bfb65, history rewritten with a scripted `rebase -i` (break after each commit, amend,
CHANGELOG conflicts resolved line by line) and one `--fixup=amend:` + autosquash. Before: base on 9772; after: wt on 9771.
Pictures: .../uxb/uf/f1/fixshots/*-after.png (and -before for goals, income-320, debts-320, alerts, alerts-320); script
.../uxb/uf/f1/fixcheck.mjs.

## Per finding

| id | verdict | what was done |
|---|---|---|
| f1-P1 (3) | fixed (change taken out) | The visit-line commit (51cdc3d: `data-visit-line`, the visit counter in dom.js, the keepWays selector in core/app.js, tests/uf-f1-visit.test.mjs, its CHANGELOG and CONVENTIONS lines) is dropped. One rule again on every list, the old one: after Back the green line and its Undo come back (measured: Contacts, Remove > Dashboard > Back: "Kim Sample removed. Undo" is back). core/app.js is no longer in the diff. |
| f1-P2 (3) | fixed | `.notice.info` is still calm but a box: `border-color: var(--line-2)` (grey edge), `background: var(--panel-2)`, `color: var(--text)` (dark words, 17:1). No blue. Withdrawal order (retired couple, 390): three grey-edged boxes with dark words; the filled button sits in a plain box (fixshots/withdrawal-after.png). Test: item 4 pins the grey edge, never transparent, and dark words at >= 4.5:1 in light, dark and the dark media block. |
| f1-P3 (3) | fixed | The Change log is back to its two sentences in its plain card (modules/system/audit is not in the diff any more): card 299 px at 390 = old. Backups' folded words are drawn at the lede's own 15 px dark size (the tinted hero is gone); closed card 328 px at 390 (old 389, first build 354), 373 at 320 (old 456). Opened 453 (old 389): the part's own row; it opens only on a tap. |
| f1-P4 (2) | fixed | `ui.intro` (core/ui/dom.js) and `.intro*` (base.css) are removed. Backups uses `part()` of core/ui/more.js, kind "item", titled "More about these copies": a 328 x 44 px row that names what it holds. Kind "item" because the first-view vocabulary check (S4) refuses a free title on a "more" part; an item is not remembered across a reload (shut on each visit), which I prefer to inventing a vocabulary word. Backups' module test now has the S11 test the check asks of a page that uses the helper (opening the part writes nothing). |
| f1-P5 (2) | fixed | The pill-on-first-line rule left base.css; it is Needs attention's own scoped rule (`.al-root .al-t`), with `flex-wrap: wrap` and the title at `flex: 1 1 60%`, so a pill that would leave the title under 60% drops under it. Goals, Income (retired couple, 320) and Debts (sam, 320): pill positions and row heights identical to the old app (fixcheck before/after). Needs attention at 390: rows 25 px shorter (122 vs 147 ...); at 320 the six rows total 1211 px against 1211+28 old, one row 20 px taller, two pills drop under their words. |
| f1-G1 (2) | fixed | Same change as P5. |
| f1-P6 (2) | fixed | The rhythm rule skips what is not drawn between a row of buttons and the words under it: `:is(.out:empty, [hidden], input[type="file"])`, one or two of them. Voice notes: gap 0 -> 10 px after "Read my note / Speak instead"; Statements: 0 -> 10 px after "Choose a PDF or picture / Take a photo". Test: item 2 pins both selectors. |
| f1-P7 (3 by effect, listed 2) | fixed | The example hint and the "Our guess" line are decided when the form is drawn (and at its reset; setGuess also decides), never on input or change. Expenses, "+ Add another line", type "R": label tops 1548,1652,1755 before and after (nothing moves). Tests: item 3 and item 9 type into a box and assert the line stays (both would have failed on the first build). |
| f1-P8 (1) | partly fixed | The base.css comment, CONVENTIONS and the test message no longer say "no chip grows" (the edge adds no width; the bold words add up to about 2 px). Not done: Get started's chosen tile (a tile with its own tick badge, not a chip) and Will the money last?'s page rule with a tick (a choice made in the first build) keep their own looks: for the lead. |
| f1-P9 (1) | fixed | CHANGELOG lines reworded: the removal line is gone with its commit; "+$50: Jul 2030" now "pages that already drew their own tint gain the edge and the bold words"; the example line now says "a form that opens with a box already filled in no longer shows that box's example"; the info, pill, intro and guess lines say what is now built. |
| f1-G2 (1) | left | estate/legacy builds its own tick box outside ui.form (not in the brief); for the lead: give its label `field-tick` or move it to ui.form. |
| f1-G3 (1) | fixed in part | The core/app.js change went with the visit-line commit. Still beyond items 1 to 5 and kept (each now built per the critics): Backups' short intro (named in this run's job) and "Our guess" under an empty box (same mechanism as item 3's example, now draw-time). The lead may drop 9237d3b alone without touching the others. |
| f1-G4 (1) | not a problem | As the critic says: spacing only, no sideways scroll, no new short tap. |

## Checks (final, at 9237d3b)
- Required list (base-css, first-view/1-6, look, modules, more, static-host, ub-b2-shell, uf-f1-look, ui-checks, ui-form-guess,
  ui-kit-helpers, ui-undo, wording-left, wording-review, wording-verify, wording) + module tests of overview/alerts,
  system/backups, system/audit, cashflow/expenses, cashflow/income, cashflow/budget, balance/liabilities, debt/credit-score,
  goals/goals, household/contacts, ai/notes, transactions/statements, debt/refinance: 942 tests, 930 pass, 0 fail, 12 todo
  (claude-a's wording slips, pre-existing).
- Wide list (widemods.txt module tests, tests/*invariance*, guide and glossary tests): 506 tests, 505 pass, 1 fail:
  tests/ud-d3-invariance.test.mjs "the words did change somewhere", the same pre-existing one build.md explains (it compares
  with the sibling ../../base = b6bfb65, whose computes equal the worktree's; no compute.js in the diff).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK (3168 files).
- tests/first-view.known.json: only Backups' empty-plan entry deleted (as in the first build); no count raised.

## For the lead
- Removal and Back: the design log's e1-G2 trade-off says an Undo ends when the person leaves the page, but every list has
  always brought its line and Undo back on Back (core/app.js keepWays; Expenses and Income through their own helper). The
  first build tried to end it for the kit's lists only and broke the one rule; it is taken out. If the visit rule is wanted,
  it has to land for the kit's lists and short-form.js together, with a time limit, in one change.
- Info answers: an answer to a tap and a standing fact share `ui.notice("info")`. A second kind for answers (with an edge of
  its own) is a kit decision for later.
- Pages that stack three or more information boxes: retirement/withdrawal-order and taxes/projection (retired couple: 3).
- Get started's chosen tile and Will the money last?'s ticked chip keep their own looks (P8).
- estate/legacy's hand-built tick box (G2).
- Earlier list in build.md (strike-throughs in two pages' own CSS, local `.chip.on` tints that may go, Settings' "Try again"
  holder, Net worth's Edit/Delete row) still stands.

## Final commits (oldest first)
4893a0490bcf4374cc74f26986717b05c778c89a A chosen chip is a tint, not a second filled button
6107c481d6b9954de3c462f[number removed]ac2fef9f Buttons keep room from the words and boxes next to them
31a369f7e92be06f6edefd1ca8a80ae724cfda55 Form kit: a tick box on its words' row; heading room; examples for empty boxes
852c695523eebc23510a1ed821244f[number removed] Information boxes are quiet grey, not blue
f9d59d9efbabbc8671279b07da1bdfa8ffb109c9 A done step is grey with its green tick, no strike-through
965d0ff0c6f35dc6a58771a025131a18479b7766 A status pill stays on its row's first line
7e5e1e82567d34010c65725b[number removed]d1e855 Backups' intro is one sentence, the rest in a part
9237d3bdfde1fc066669f863ae41f93186d2f358 "Our guess" is said under an empty box only
