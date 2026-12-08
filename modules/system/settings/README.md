# Settings  (`system/settings`)

**Status:** usable
**Purpose:** connections (PC server URL + token), AI provider settings for this device, page toggles, plan import/export, plan basics (name, currency, locale).

## Inputs
Device settings from localStorage (`planner.connection`, `planner.features`, `planner.more`, `planner.look`) through
`core/api.js`, `core/features.js`, `core/ui/more.js` and `core/look.js`; plan `meta`.

## Outputs
`compute()` reports schema version, size and per-section counts for the Data card.

## Formulas
None.

## Edge cases
The AI card fills in asynchronously (it asks the server for its config first). Its one-line status (2026-11-01) comes from `aiHealth()` (`modules/ai/health.js`, shared with Ask the plan and the Dashboard): "Working", "Not answering", "No model yet", "Model missing" (the model it is set to use is not installed) or "Off" (it read "On, PC settings" while nothing answered); when it does not answer, a plain line says what to do, worded for Ollama or for another service, and an outlined "Try again" asks again. The fold, its place last and its fields are unchanged (design log, Settings round 6). Import replaces the
whole plan after a confirm; the server keeps timestamped backups of every previous save.

## Tests
`module.test.mjs`: section counts.

## Ideas / not yet
- Encryption at rest with a passphrase (see docs/PLAN.md "Security").
- Theme, font size, number rounding preferences.
- Manage devices / revoke tokens once the server supports more than one token.

## Erase and restore (stress test F6, 2026-11-11)
Erase asks with the PC sentence only when a PC holds the plan (`store.backend() === "server"`); otherwise "This is the only
copy and it cannot be undone. Download a copy first...". After the reload Settings says "Your plan was erased from this
device." once (sessionStorage `planner.erased`) with a "Start a new plan" button. Restore names what is replaced (the first
three section counts) and its green notice has Undo (the plan as it was, kept for the visit). A file that is not a plan
copy gets a plain sentence instead of the JSON parser's message.
In the sandbox the question and the notice after the reload both speak of the pretend plan.
A file with `schemaVersion` but the wrong shape is refused before anything is replaced: `planShapeProblem(file, emptyPlan())`
(compute.js) checks every key the file shares with an empty plan, two levels down: a list must be a list and a set of fields a
set of fields (so `household.people: "x"`, `holdings: "oops"`, `meta: "oops"`, `household: null` are refused). Missing keys are
fine (migrate fills them). Before this, `household.people: "x"` restored and then stopped the app from opening at all.
Right after an erase, Plan basics' Save is outlined, so "Start a new plan" is the one filled button on the first screen
(review N5); on a normal visit it is filled again.

## Screen: hide the amounts (2026-11-13, gap design 8)
The third card, a shut row "Screen" drawn by `looks.js` (`lookCard`), holds the tick **"Hide amounts on screen"**. The
same choice is the menu's first row, right under "Find a page": "Hide amounts" / "Show amounts" (`core/app.js`
`hideRow`), two taps from any page with no scrolling. (Built first as the menu's last row; a review on 2026-11-13 found
it under 18 topics, 1,433 px down on a 568 px screen, so it moved up. A test keeps it before the first heading.)
On this phone only: `core/look.js` keeps it in localStorage `planner.look` (`planner.look.sandbox` in the sandbox) as
`{ fmt: 1, hide: 1 }`; nothing is stored while it is off. Never in the plan (`store.update` is never called), never sent
to the computer, never in "Download a copy" (which writes `JSON.stringify(plan)` and nothing else).

How it hides (decided against the gap spec's mechanism, and why):
- The spec had `money()` and `signed()` return dots. They do not: the same functions write the questions sent to the AI
  helper, the files a person downloads and the printout, all of which must keep their amounts, and the browser's print
  event leaves no time to draw a page again. Instead `core/look.js` covers what is drawn: every text node under `<body>`
  is passed through `maskAmounts()` (pure, `core/format.js`) as it appears (a MutationObserver, so an answer worked out
  on the computer, a green line and the bottom note are covered before they are painted), and put back while the browser
  prints (`beforeprint` / `afterprint`) or when the tick is undone.
- `maskAmounts(text)`: a number with a currency sign or code beside it becomes `•••`; the sign or code and a plus or
  minus before it stay. It reads every form `money()` writes for the currencies and formats Settings offers (USD, EUR,
  MXN, GBP, CAD in en-US, es-MX, es-ES: "$1,234", "MX$1,234.50", "USD 1,234", "1.234,50 €", "1234 US$"), the short forms
  pages write by hand ("$2.4M", "$450k", "$1.2 million", "$500-900") and a tile's figure with its wrap points. A number
  with no currency beside it is left: "45%", "2026", "age 67", "3 years".
- `maskAxisLabel(text)`: inside a chart (`<text>` / `<tspan>`), a label that is only a short figure ("418k", "1.3M")
  becomes dots; years, ages and percentages stay. The chart keeps its shape.
- The words a screen reader says for a thing, and what a long press shows (`aria-label`, `title`, `aria-description`,
  `aria-valuetext`, `alt`: `SAID_ATTRS`), are covered the same way and put back the same way, so a tile named "Left over
  each month: $3,884" is not read out loud either (review, 2026-11-13: these were left as they were). An address
  (`href`) and the example inside a box (`placeholder`) are never touched.
- Odd forms a hand-written sentence could carry are read too: the sign after the currency sign ("$-50"), a code tight
  against the figure ("USD1,234"), thousands set off by a space before three digits or by an apostrophe ("$ 1 234",
  "$1'234"), and the codes AUD, NZD, CHF and JPY.
- Boxes (`input`, `select`, `textarea`) are skipped: a form opened on purpose shows its own figures.
- `fmt.hidden()` tells a page the amounts are hidden, for one that draws them some other way than as text. None does today.
- `?look=hide` in the address hides for the visit only (screenshots and checks); never stored.

What it does not cover: an amount written with no currency sign and no "k"/"M" in a chart (a bare "1,234" in a table
cell). A sweep of all 161 household pages with the sample family
found 3,474 amounts covered and none of these in a table; the bare figures left were counts ("1,000 pretend futures").

The green lines (one test each, `tests/look.test.mjs` and `module.test.mjs`): on, "Done. Amounts on this phone now read
as dots. "Show amounts" in the menu brings them back."; off, "Done. Amounts show again." The shut row says "amounts
hidden" while they are. The row stays open on the draw after a tick. "Erase the copy on this device" shows them again
(`forgetLook`, before the plan goes).

The row's name is one word, "Screen", because Settings' first view is at its allowed count on the empty plan (200 words
in `tests/first-view.known.json`; 199 before, 200 now; 213 to 214 with a plan). The spec's name, "How this phone looks",
is plainer and would need that count raised to 210. The row is drawn like Settings' other folded cards, not with
`part()`: one part on the page makes the first-view check treat Settings as drawn with parts and refuse its own folds.

Tests: `tests/look.test.mjs` (the masking, every currency and format, percentages never, the screen pass and its undo,
the key, the sandbox key, the plan's bytes, every page's `compute()` byte-identical with hiding on over the fixture plans
and the invented households) and this module's `module.test.mjs` (the row, the tick, erase).

## Screen: text size and light or dark (2026-11-13, gap design 9)
Under the hide tick, in the same shut row, two rows of chips drawn with `choice()` (`core/ui/more.js`; presets only, no
box): **"Text size"** (Usual, Larger, Largest) and **"Light or dark"** (Like the phone, Light, Dark). The first chip of
each is on for a new phone and nothing is stored. Kept by `core/look.js` in the same key:
`{ fmt: 1, text?: "larger" | "largest", theme?: "light" | "dark" }`.
- Text size: `<html data-text="larger" | "largest">`; `core/ui/base.css` steps every size token up together.

  | token | Usual | Larger | Largest |
  |---|---|---|---|
  | `--fs-xs` | 12 | 14 | 15 |
  | `--fs-sm` | 13 | 15 | 17 |
  | `--fs` (the base) | 15 | 17 | 19 |
  | `--fs-md` | 17 | 19 | 21 |
  | `--fs-lg` | 20 | 22 | 24 |
  | `--fs-xl` | 26 | 28 | 30 |
  | `--fs-2xl` | 32 | 34 | 36 |

  Each token grows by at least the base's own step (2 px, then 4 px; the small print by 3 or 4 px at Largest, so it
  reaches the usual body size). Boxes stay at `max(16px, var(--fs))` (no zoom on an iPhone) and taps at 44 px. The
  reason for the choice is WCAG 2.2 success criterion 1.4.4 "Resize text" (W3C Recommendation, 5 October 2023; read
  2026-11-13). A size a page writes as a bare px in its own style (chart labels at 12 px, the pills) does not grow.
- Light or dark: `<html data-theme="light" | "dark">`. `core/ui/base.css` holds the dark tokens twice, once for the
  phone's own dark (`@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`) and once for the choice
  (`:root[data-theme="dark"]`); a test keeps the two identical. The `color-scheme` meta and the two `theme-color` metas
  follow, so the browser's own parts (pickers, the bar above the page) match.
- `index.html`'s `<script id="look">` reads the key and sets both attributes before the style sheet loads, so a page
  never flashes in the other size or colours; `core/look.js` `start()` says the same again at boot. A test runs that
  script (stored, sandbox key, `?look=`, a broken key, storage blocked).
- `?look=largest`, `larger`, `light`, `dark` (commas between; with `hide` too) in the address: this visit only.
- Green lines, one per chip: "Done. Text is now larger on this phone.", "Done. Text is now at its largest on this
  phone.", "Done. Text is back to its usual size.", "Done. The app now stays light on this phone.", "Done. The app now
  stays dark on this phone.", "Done. Light or dark now follows the phone's own setting." Each is drawn right under the chips (or
  the tick) that were tapped, so it is read where the finger is and the shell's bottom note has nothing to repeat. The
  shut row says "larger text", "largest text", "light", "dark"; several with commas between ("amounts hidden, largest
  text, dark"), wrapping under the title when long. It was "3 changed", which said nothing (review, 2026-11-13).
- Looked at (2026-11-13): every one of the 161 household pages at 320 px with the sample family, usual text against
  `?look=largest`: no page gains a sideways scroll and no button, link-button, row or box falls under 44 px. Two fixes
  came out of it, both only while a text size is chosen: a fold's status and a record's value may wrap.
- Not done: Balance > Accounts keeps one chart colour of its own under the phone's dark only (legible either way).

## How much to show (2026-11-13, opt C7; the owner's "toggles", 2026-11-12 and 2026-11-13)
The second card, after Plan basics, drawn by `show.js` (`howMuchCard`): two ticks, both off on a new phone, on this phone
only, never in the plan (`core/ui/more.js` `detail`, localStorage `planner.more`, `planner.more.sandbox` in the sandbox).
- **"Show how answers are worked out"** (`detail.working`): every part of kind `how` and `more` starts open on every page,
  which is every "How this is worked out" in the app (opt C6 drew the last hand-written ones through the helper) and the
  "N more ..." rows the helper draws. Never a part with boxes (`own`, `figures`), an item, the menu or an add form.
- **"Show every box in forms"** (`detail.boxes`): every `ui.form` "More details (optional)" starts open (the kit's
  `setMoreOpen`, which `core/app.js` hands over with `detail.init(ui)` before each page draws).
- Short (simple first): the title, the two ticks with their words as the label, and "On this phone only; your plan stays
  the same." No line under a tick: what a tick opens is said in green when it is ticked ("Done. ..."), and only what is
  true. The forms tick says "Done. Most forms ..." while two forms still draw their own "More details (optional)" (Goals'
  add form, Quick answers); `module.test.mjs` finds them in the sources and fails when the last one is converted, so the
  words lose "Most" then; it also fails if a hand-written "How this is worked out" comes back.
- A tick acts at once (no Save), says so in green under the ticks, and is undone by the same tick. Ticking
  "Show how answers are worked out" either way forgets the rows a person shut against it.
- `core/app.js` calls `detail.init(ui)` in `show()` before each page draws; a test reads that line in the source (the shell
  needs a browser), since without it a saved forms tick would show ticked here and open nothing.
- When this phone keeps rows a person opened by hand: "N rows you opened stay open on this phone. Each shuts by itself if
  its page goes 90 days without a visit." and an outlined "Shut them all".
- "Erase the copy on this device" forgets all of it too (`forgetShown`), before the plan goes.

Why its own file: Settings draws no optional part, it only reads and writes this device's choices. The first-view check
(`qa/first-view-lib.mjs`) counts a view that imports `core/ui/more.js` as drawn with parts and then refuses every fold
written by hand; Settings' folds (the page topics, Advanced) are the owner's (2026-09-15) and stay as they are. The card
can also be drawn in a Node test without the PC connection and the AI helper the rest of the page needs. If the check
learns to tell the part helpers from the device store, the card can move back into `view.js`.

The card adds 24 words to the first view (Settings 189 to 213 with a plan, 175 to 199 on the empty plan): the counts file
allows 220 with a plan and 200 on the empty plan (was 180 and no plan entry), a rise on purpose, said in docs/DESIGN_LOG.md
2026-11-13. A line under each tick would cost about 26 words more; the green line after a tick says it instead.

## How the helper talks to you (2026-11-16, gap list next 60, item 58; X8)
**What the person sees.** Nothing new while no page that talks is offered: the row is drawn only while Ask the plan or
Explain a page is (build view, or the AI helper answering; the page switched on), because the household's view never shows
the helper's words without the helper (design log 2026-11-06). So Settings' first view counted in Node is as it was. With
the helper: one more shut row after "Screen", **"How the helper talks to you"**, drawn by `talk.js` like Settings' other
folded cards (an `h2` in the summary; `looks.js` says why not `part()`; its chips are `core/ui/more.js` `choice()`). It
says nothing while the helper talks plainly, and "talks gently" or "talks bluntly" otherwise (lower case like Screen's
"larger text"; a bare "blunt" did not say what it described once the row was shut).

Open, word for word: "For the helper that answers your questions and explains pages. Only the words change: the figures
still come from your plan." (It names what the two pages do, Ask the plan and Explain a page, not their names, which a
person does not meet in Settings.)
Three chips, Gentle, Plain (on for a new device) and Blunt; a tap acts at once and says in green, under the chips: "Done.
The helper now talks to you gently." / "Done. The helper talks to you plainly again." / "Done. The helper now talks to you
bluntly." Then "For example, when eating out went over the budget:" and one line per tone on the same invented finding
($460 spent against $400 planned):
- Gentle: "Eating out came to $460 this month, a little over the $400 you planned. A quieter week or two would bring it back."
- Plain: "Eating out came to $460 this month, $60 over the $400 you planned."
- Blunt: "You spent $60 more on eating out than you planned. Cut back for the rest of the month."

and "On this phone only; your plan stays the same." The figures are round invented ones, labelled as an example; no current
figure is used. What each tone tells the model, and why Plain changes nothing: `modules/ai/assistant/README.md`.

**On this device, not in the plan** (builder's choice; why: the assistant's README): `localStorage planner.tone`
(`planner.tone.sandbox` in the sandbox) through `modules/ai/assistant/tone.js`; Plain is stored as nothing; "Erase the
copy on this device" removes it with the other choices of this phone. Nothing here calls `store.update`.

Tests (`module.test.mjs`): no row without a page that talks (no helper; both pages switched off), a row with one or in the
build view, after Screen and before Pages; shut, no status on Plain, three chips with Plain on, no box, the words in order;
each chip stores, says its green line under the chips, keeps the row open and never writes the plan; Plain removes the
key; the next draw is shut; read back from storage; Erase forgets it; a broken or foreign stored value reads as Plain.

Brief against the code: the gap brief asked for no hand-written `<details>`; on Settings the new row is drawn like the
page's other folded cards, as `looks.js` does, because a `part()` there would make the first-view check refuse the page's
own folds (the page topics, Advanced) that the owner reviewed.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
p13-erase-copy: "Erase the copy on this device" became "Erase my plan from this phone" ("Erase the pretend plan" in the sandbox), moved out of the row beside Download into a quiet row "Start over" at the end of Your data, whose line says "Download a copy first: it cannot be brought back." (in the sandbox: "This erases only the pretend plan.", which says what goes before it reassures: e1-G3) (or "this phone only" with a computer). Its question stays, in plain words: "Erase your plan from this phone? Everything you typed here is deleted and cannot be brought back. Download a copy first if you may want it." Restoring from a file keeps its question too: "Replace your plan with the copy in plan-2026-11-01.json? Everything in your plan now (...) is replaced by what is in that file. You can undo it right after, on this page."

## Where the plan is kept (p13-where-kept, usability batch ui, track i1, 2026-11-30)
Your data's quiet line under Download a copy and Restore from a copy says the sentence Help and Backups say
(`modules/system/help/where.js`), then "Restoring replaces this plan with the file." ("Keep a copy anywhere." went: Download a
copy says it). The folded PC connection ends with the same sentence (it said "Your plan is saved in this browser only." / "...
on the PC.") and opens with "Once connected, your plan is saved on your PC, ..." (it said so before anything was connected).
No button renamed or moved. Tests: `tests/ui-i1-where-kept.test.mjs`.

## Pages lists what this phone can show (p13-settings-pages-list, usability batch uk, track k5, 2026-12-06)
Each topic's fold lists the pages this phone can show (`ctx.shown`, the menu's own test: ready, not a builder's page, and
answering if it needs the computer or the helper), on or switched off, so a page switched off can be switched back on; the
build view lists every page, as before. `topicPages(mods, groupId, { shown, enabled })` (compute.js, pure) gives them in
order with `on` and `total`; the fold says "N of M on", and N is the number Help gives for the topic ("N pages"). Without a
computer, System no longer lists Backups and Change log (they could not open here). No words about the computer or the
helper are added; the pills still say only when a page was switched. Not done: the gear icons of Backups and Change log are
those pages' own module.js (another lane).

## The PC connection's status (usability batch vc, track c5, 2026-11-26)
The folded "PC connection" said "Connected" whenever the plan was kept on the computer (`store.backend() === "server"`),
even with the computer off, and "Not connected" in the sandbox while the computer answered; Diagnostics' "The PC" said the
opposite in the same session (review p13-settings-connection-vs-diagnostics). The fold's status now starts "Checking…" and
then says "Connected" / "Not connected" from `api.ready()` (GET /api/health), as Diagnostics does. The one `api.ready()`
call Settings already made for the token help feeds both, under the same guard: when `api.health` is already there it is
read (`health.ok`) and nothing is fetched. `whereKept(onPc)`, Save, "Test the connection" and the token help are as they
were; nothing else moves. Tests: `tests/vc-c5-pc-status.test.mjs`.
