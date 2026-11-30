# uf / f1, round 1 (items 1 to 5): the shared look -- design

Worktree: .../uxb/uf/f1/wt (detached from b6bfb65). Base copy: .../uxb/uf/base (served on 9779 for before pictures).
Ports: 9770 (after), 9779 (before). Measure script: .../uxb/uf/f1/look.mjs (16 pages, 390 light, 4 of them dark / 320 / Largest).

## 1. A chosen chip is not a filled button (p1-08, p2-selected-chip-is-a-filled-button)
Now: `.chip.on` = solid accent with white text, the same paint as the one filled button (Monthly check-in "October 2026"
under "Next: ..."; Budget "This week"; Quick answers "30 years"). Seven pages already re-paint it locally (setup, payoff,
debts, expenses, income, sinking funds, projection), the rest show two or three solid blue things.
After: one rule in core/ui/base.css: `.chip.on { background: var(--accent-soft); border-color: var(--accent);
color: var(--accent-ink); font-weight: 700; box-shadow: inset 0 0 0 1px var(--accent) }` (a 2 px accent edge without
moving anything: widths do not change, so no chip row re-wraps). No check mark added globally (Will the money last? keeps
its own). Light and dark from the tokens; contrast measured (accent-ink on accent-soft) >= 4.5:1 in both.
Words: none change. Census: qa/first-view-lib.mjs already skips chips (isFilled: !has(el, "chip")): no count moves.
Tests that pin it: none on the paint (tests pin class names "chip on", unchanged). New test: tests/uf-f1-look.test.mjs
reads base.css: .chip.on has no var(--accent) background, uses accent-soft/accent-ink, and the contrast of the tokens.

## 2. Buttons touching their neighbours (j1-btn-text-gap, p1-33, p4-form-button-gap)
Now: a button followed by a sentence sits 0-1 px from it (Emergency fund, Will the money last?), help lines run into a
Save (Pay off debts), a notice's Undo sits on the next card, a button row after a notes box touches it, the guide strip's
two text buttons ("Show me where" / "Done? Go to Next") sit 5 px off one line (align-items: baseline).
After: one rhythm block in base.css: a button or a.btn directly followed by text (p, small, .help, .muted, .lbl) gets 10 px;
text, a box or a field directly followed by a button, a .row of buttons or .form-actions gets 12 px; a notice gets
var(--gap)-like 12 px below when it holds an Undo (.notice:has(.notice-actions)); guide frame's .gb-links aligns center.
Selectors only in block flow (never inside .row/.chips/.form-actions/.rec-actions, which have gap). Measured by the
script: pairs of a button and text with < 6 px between them, before and after.

## 3. Form kit: tick box on its label's row; heading space; example hints (p2-form-kit-tick-and-heading, p4-score-checkbox-layout)
Now: "I must pay this (not optional)" then a lone 20 px box on the next line; "Edit Eating out" touches "What is it";
the edit form of "Eating out" still says "for example, rent".
After: ui.form draws a tick box as `label.field.field-tick` = [box] words on one row, the whole row >= 44 px tall and
tappable, the help (if any) under the words. A heading directly before a form (h2/h3 + .form) gets 12 px. A help that is
only an example (starts "for example" / "e.g.") is hidden while its box holds a value and shown again when emptied.
Files: core/ui/dom.js (case checkbox, field()), base.css. Tests that pin it: tests/ui-checks / ui-form-guess (structure),
settings module test (toggle-row, its own markup, unchanged). New tests in uf-f1-look.

## 4. Information boxes are quiet (p8-pill-and-notice-colours)
Now: `.notice.info` = accent border + accent tint: stacked (Roth conversions, Withdrawal order) they read like alarms and
blue also means "chosen".
After: `.notice.info { border-color: transparent; background: var(--panel-2); color: var(--text-2) }`: a calm grey box, no
border; green/amber/red keep their meaning. Grouping into one fold is a page's work: pages stacking 3+ listed for the lead.

## 5. Done steps lose the strike-through (p1-24)
Now: `.steps li.done .lbl` is grey AND struck through in the guide's list (reads as removed).
After: grey, no line-through; the green tick circle says done. Other three lists' own markup is the pages' (for the lead).

Proof nothing else moved: no compute.js in the diff; the wide list (invariance tests, guide, glossary); first-view counts
before/after for the 16 pages (node qa/first-view-node.mjs).

# Round 2 (items 6 to 10) -- design
Script: .../uxb/uf/f1/items2.mjs (before on base 9779, after on wt 9770; measures pill place, intro lines, notice top vs bar,
visible help under a filled box, lines after Back); look.mjs reused for the sixteen pages.

## 6. Pills stay on the title's row (p1-25)
Now (b6bfb65): Needs attention draws its pill on a line of its own under the title (an earlier fix moved it flush left), so
every row is one line taller: "Emergency fund is thin" / "fix now" / detail.
After: shared rule in base.css: a `.page-list .t` that holds a `.pill` is a flex row, the words wrap on the left, the pill
sits at the right of the first line (flex: none, never wraps). alerts/view.js puts the pill inside `.t` (title in a span).
Words unchanged; text order unchanged (title, pill word, detail). Tests: grep al-pill: none. New test in uf-f1-look.

## 7. One short intro (p13-hero-size)
Now: Backups' lede runs 7 lines at 390 (9 at 320), Change log 4, in a plain card.
After: `ui.intro(first, rest)` in core/ui/dom.js: the first sentence as the lede, the rest hidden behind one quiet text button
"More" (aria-expanded; "Less" to close; opening changes nothing in the plan). Backups and Change log use it and the tinted
hero card (`card accent hero`) like Help and Methods. All their words kept; only "More" is new.

## 8. A notice brought into view sits under the bar (j3-09, css part)
Check first: html already has scroll-padding-top (bar + 12) and app.js moves a partly hidden save line to 12 px under the bar.
If it does not reproduce: say so and skip.

## 9. "Our guess" only for an empty box (p3-guess-line-under-own-value)
Now: Debts > edit Visa card: the box holds 23.9 and the line under it still says "Our guess: the average rate on cards...".
After: the form kit draws the guess sentence in its own span (`.help-guess`) inside the help line; it is hidden while the box
holds a value and back when emptied (input/change/reset). The field's own help stays. textContent unchanged (the span stays).
setGuess() draws the same way.

## 10. A removal's line belongs to its visit (ue recheck, new problem)
Now: Contacts: Remove, leave for the Dashboard, Back: "Kim Sample removed. Undo" is drawn again.
After: removeWithUndo notes the visit (a counter the kit raises when the page part of the address changes); `notice()`
from an earlier visit returns an empty hidden span (so pages that append it need no change) and the run of removals ends.
