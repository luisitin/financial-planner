# Backups  (`system/backups`)

**Status:** usable (phase 10; built by claude-b from codex's idle lane)
**Purpose:** Earlier copies your PC keeps of your plan: see what changed since one and put it back if something went wrong.

The PC server copies `data/plan.json` to `data/backups/plan-<time>.json` before every save and keeps the newest
`data.backups` (default 50; `server/server.mjs` `writePlan`). This page lists them, shows what is different between a
copy and the plan now, and puts a copy back after a confirm.

## Inputs
The whole plan (`needs: ["*"]`, to compare against a copy); a restore replaces it (`writes: ["*"]`).
Server routes: `GET /api/plan/backups` (the names, newest first) and `GET /api/plan/backups/<name>` (one copy; added
with this page: served only when the name is in the backups folder's own list and looks like `plan-…json`, never a
path; 404 otherwise, 422 for a copy that is not valid JSON; `tests/server-backups.test.mjs` runs a copy of the server
in a temporary folder to check it, path tricks and a malformed name included).

## Outputs
`compute(plan)` -> `{ size }`. Also exported: `whenOf(name)`, `listOf(names)`, `diffPlans(older, newer)`,
`diffCopy(copy, plan)`, `asPlan(json)`, `unstamped(plan)`, `sectionLabel(key)`, `sizeOf(plan)`, `changeWords(diff)`,
`SECTIONS`, `STAMPS`. system/audit uses `SECTIONS`, `sectionLabel`, `unstamped`, `whenOf` and `listOf`.

## Rules
- **A copy's time**: from its name, `plan-YYYY-MM-DDTHH-MM-SS.json`, which the server stamps in UTC
  (`new Date().toISOString()` with ":" and "." replaced); shown in the browser's own time, with seconds when two
  copies share a minute. Other names are left out.
- **What is different** (`diffCopy`, copy -> now). The copy is a file as it was saved, perhaps before the app added a
  section or a default, while the plan in the app has been brought up to date by `core/schema/migrate.js`; so the copy
  is brought up to date the same way first (on a clone), and only real changes show. Then `diffPlans`, section by
  section, in the plain names of `SECTIONS` (a section not named there: its key split into words):
  - a list of records with an `id` (or `key`): records added (in now, not in the copy), removed, and changed (same id,
    different content); anything in such a list that is not a record (a null left by a hand edit) counts as one of
    its own, so the comparison never breaks;
  - an object (household, retirement, taxes…): the number of its top-level details that differ;
  - anything else: "changed";
  - a missing section and an empty one (no records, no details, no text) are the same;
  - `meta` counts without its save stamps (`STAMPS`: `updatedAt`, `createdAt`, `updatedBy`), so a change of the
    plan's name, currency or language shows as "Plan name and currency"; `schemaVersion` never counts.
- **A copy the PC sends** (`asPlan`): an object with a `schemaVersion`; anything else (a file holding `null`, a list)
  is treated as damaged, never compared.
- **Putting a copy back**: `store.replace(copy)` after a confirm; the store saves it to the PC 400 ms later, and the
  server copies the plan as it was before writing, so the restore can itself be undone from the list. The list is then
  read every 600 ms (up to 8 times) until a new newest copy appears; the confirmation says the plan from a moment ago
  is the newest copy only when it is there, else that it will show once the PC has saved it.
- A copy identical to the plan now offers no restore.
- **Each visit asks the PC afresh**: `render` returns a cleanup (the shell runs it before every redraw and every new
  page) that forgets the list, the copy opened, "Show all", and any copy that could not be fetched; a damaged copy
  stays known as damaged.

## Edge cases
- Not connected to the PC (the plan is saved on this device only): a card saying so, with a filled Open Settings.
- No PC address at all (the phone link on GitHub Pages with nothing typed on Settings; `api.base()` is blank): the
  same "Not connected to your computer" card, in the sandbox too, and nothing is asked. Decision 2026-11-11: it used to ask
  the site's own `/api/plan/backups` in the sandbox (a 404) and show a red "Your PC did not send..." notice about a PC
  that was never set up (`tests/api-base.test.mjs`, `qa/flows/static-stall.mjs` scenario `no-pc`).
- The sandbox with a PC: the store reports "local" there, so the page asks the PC anyway. Only once the list is drawn, a quiet
  grey line at the foot of the "Copies (N)" card, after the rows and "Show all": "You are trying things out on a pretend plan.
  These are copies of your real plan. Putting one back changes the pretend plan only." (p13-sandbox-words, usability batch
  uq, track q4: it was an amber notice in the intro, above every state, the "Not connected" card included); the comparison is labelled "This copy of your real plan" and "Your pretend plan now"; the confirm says the
  pretend plan is filled with the copy and the pretend plan you have now is not kept (no copy of it is made).
- The list cannot be read: a plain error with a filled Try again (the technical text under "Show details"); a 401
  (only reachable in the sandbox, which asks the PC anyway) asks for the PC's access code instead.
- A copy cannot be opened: damaged (422, or not a plan): says so, with Close; no longer on the PC (404, removed as
  newer copies were made): Read the list again; not sent (no network, another status): Try again. Each has Close.
- A copy is fetched once while it loads (a redraw does not ask again); the opened copy sits in a tinted box so its
  changes do not look like more copies.
- No copies yet: "No copies yet. Your computer makes the first one the next time your plan is saved after a change, so you
  can go back if something goes wrong." (p13-backups-empty-next: it says what a copy is for).
- No copies yet in the sandbox: "Your real plan has no copies yet. Changes you try on this pretend plan are never copied: it
  stays in this browser." instead of the promise above, which would never come true there: `core/store.js` keeps the pretend
  plan in this browser and returns from a sandbox save at once, and `server/server.mjs` `writePlan` makes a copy only when the
  real plan file is saved (p13-backups-sandbox, usability batch vc, track c3).
- **The heading is the answer** (p13-backups-words, p13-hero-answer-shape; vc c3): the state (not connected, asking, failed,
  empty, list) is worked out before the intro card is drawn, and `headOf(state, { sandbox, newest })` in the view gives the
  heading: a list, "Newest copy: Dec 5, 2026, 3:04 PM" (the newest row's own `at()`, with seconds when two copies share a
  minute; "Your real plan's newest copy: ..." in the sandbox); none, "No copies yet" ("A pretend plan makes no copies" in the
  sandbox); not connected, asking or failed, the page's name "Earlier copies of your plan". The lede and "More about these
  copies" stay as they are. Tests: `tests/vc-c3-copies-head.test.mjs`.
- The way on: only beside a drawn list, a "More on this" card (`links()` from `core/ui/more.js`) at the page's foot, two
  questions: "What did each save change?" (to the Change log, "Every save, with its day and time") and "How do I keep a copy
  for good?" (to Settings, "Download a copy under Your data"). None in the Not connected, asking, failed or empty states;
  an empty plan's way on stays the shell's one "Set up my plan" row. Tests: `tests/uq-q4-backups-sandbox.test.mjs`.
- More than 10 copies: the newest 10, then "Show all".
- The page never redraws after you have left it (each async step checks the page is still on screen).

## Tests
`module.test.mjs` (7): a copy's time and the list order; what is different (records added, removed and changed;
object details; a value; sections in order; one-sided sections; records keyed by `key`; a section the app does not
name, in words); the plan's name and currency count, the save stamps do not; an old copy brought up to date shows no
change nobody made, and the copy itself is not changed; missing and empty sections are the same; a null in a list of
records never breaks it; every section of a plan has a plain name; what counts as a plan; a plan's size.
`tests/server-backups.test.mjs`: the server routes.

## Ideas / not yet
- Show which records changed (names of accounts or goals), not only how many (the Change log, `system/audit`,
  names them save by save).
- Download one copy as a file (Settings downloads the plan as it is now).

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Put this copy back" keeps its question (a copy laid over the whole plan): its words already say what happens to the plan as it is now.

## A short intro (usability batch uf, track f1, 2026-11-26)
The intro card shows its first sentence; the rest of the intro waits in one quiet part, "More about these copies"
(`part()` of core/ui/more.js, kind "item": a 44 px row that names what it holds), drawn at the size the
intro had. No words were dropped (p13-hero-size: the intro ran seven lines on a phone, nine at 320 px).

## Where the plan is kept (p13-where-kept, usability batch ui, track i1, 2026-11-30)
The intro starts with the sentence Help and Settings say (`modules/system/help/where.js`), then what these copies are:
"Your own computer keeps your plan; this device keeps a copy. Every time your plan changes, your computer first keeps a copy of
how it was." while the computer keeps the plan; "This device keeps your plan. Earlier copies are kept only by your own
computer, while this device is connected to it." otherwise, by the same test as Help and Settings (`store.backend()`; in the sandbox the plan on screen is the pretend one,
kept in this browser, and the quiet sandbox line at the foot of the list says the copies listed are the real plan's). The "Not connected" card no longer repeats where the plan is: "This device is not
connected to your computer right now, so there are no copies to show. Tap Open Settings and look under PC connection."
Tests: `tests/ui-i1-where-kept.test.mjs`.
