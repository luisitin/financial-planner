# Documents checklist  (`estate/documents`)

**Status:** usable (phase 8)
**Purpose:** The papers that protect the family (a will, powers of attorney for money and health care, a living will, a HIPAA release, a guardian for the children), which are signed, where the originals are kept, and which to look at again.

## Inputs
`household.people` (adults; children under 18 need a guardian), `estate.documents`. Writes `estate.documents[]`: `{ id, kind, personId ("" for household papers), status: "done"|"started"|"none", done (kept in step with status, for older readers), updatedAt, where, notes }`.

## Outputs
`compute(plan, { today })` -> `{ items[], required, done, share, minors[], warnings[] }`; each item `{ key, kind, label, what, personId, personName, optional, status, updatedAt, where, notes, stale, reasons[], id }`.

## The list
Per adult: will, financial power of attorney, health care power of attorney, living will, HIPAA release. For the household: a guardian for the children (only with a child under 18), and, worth having, a living trust and a letter of instruction. The usual estate-planning starting set; names and signing rules differ by state (the page says it is a reminder, not legal advice).

## Rules
- Required = every non-optional item; done = those with status "done" (or the older `done: true`).
- Look at it again (`stale`) when signed `REVIEW_YEARS` (5) or more years ago (whole years, `ageOn`), or, for a will, guardian or trust, when someone in the household was born after it was signed.
- Warning: a child under 18 and no guardian signed.

## Tests
`module.test.mjs`: an empty plan, the family's list and the guardian warning, signed papers counted and flagged (old, a child born since), the older `done` flag, a grown child.

## Ideas / not yet
- Life events that call for a review (marriage, divorce, a move to another state) from the household's history.
- Where each is kept, as a printable sheet for the executor (Reports).

Review 2026-11-06 (round 7): a reason to look at a paper again says "you were born after it was signed" for the unnamed first adult ("Me"), with the verb to match; typed names read as before, and the row labels ("Will: Me") keep the name as a label (core/words.js). Words only. Test: "the first adult left unnamed ("Me"): a reason to look again says you ...".

## Stress test 2026-11-11 (touch and input)

- The square beside a paper is its own 44 px button: one tap marks it signed (dated today, or keeps its date) and another marks it not signed; the name opens the details form as before. Its green line is drawn at the foot of the page (the shell repeats it at the bottom of the screen) and a visit that opened on the intro keeps it, so nothing above the thumb moves between ticks (IE-6).

## First screen's action (stress test MR-7, 2026-11-11, claude-f)
Needs attention's "Name a guardian" opened this page with no button anywhere on it. `nextPaper()` in compute.js picks the
paper to start with: the guardian when there are children and none is named, else the first essential paper not signed,
in the list's order; never an optional one. The page draws it as one filled button ("Name a guardian ›", "Start here: Will
for Ana ›"): inside the warning when there is one, else at the foot of the intro or the Signed card. Tapping it opens that
paper's form where it is, scrolls it to the middle and puts the cursor in Status.
Only one paper's form is open at a time: opening another row, by its name or by the button, closes the one that was open.

## Review 2026-11-11 (claude-r round 2 and its attack, claude-f)
- While the paper the top button opens is open, its form's Save is the one filled button (N13).
- The guardian's form asks "Who would raise the children?" first; the answer is kept in the paper's `notes` (N14).
- A guardian typed but not in a signed will yet is said as chosen: the warning reads "You chose who would raise Cy (Aunt Kay). Until a signed will names them, a court would still choose...", the row reads "Chosen: ...", the button "Put the guardian in your will". Needs attention says the same. Choice made without the owner: a name alone does not count as done, since only a signed will does.
- For a few hours (6a29d2a, on main) the name was typed into Notes. A guardian with no `who` and a one-line note of up to four words fills the "Who would raise the children?" box from it; it counts as chosen only once Save stores it in `who`. Choice made without the owner: no migration, since an old note cannot be told from a name for sure.

## Usability review 2026-11-26 (uo-o3: p10-05, p10-11, p10-12)
- Papers are named as people say them: `paperName(item, single)` in compute.js gives "Your will" for one adult (or nobody on
  file, or an adult left unnamed, "You"/"Me") and "Ruth's will" for each of a couple; household papers keep their names.
  `paperGroups(d)` heads the list "Your papers" (one adult) or "For each of you" (a couple), "For the household" (only the
  guardian, with a child under 18) and "Worth having". `adultCount(d)` counts the adults the list is drawn for. Additions
  only: `label`, `personName` and `nextPaper()`'s words are as they were.
- The intro is two short sentences ("Tap the square beside a paper to mark it signed..." unchanged); the rest is one shut
  part of core/ui/more.js, "More about these papers" (kind "item", status "one lawyer visit"), at the intro's own size. A
  visit that opened it keeps it open across the redraw after a tick or a Save (test "S11"); opening it writes nothing.
- "More on this" is the shared `links()` card: "Who is named on each account and policy? Beneficiary audit" and "Who could
  get into your online accounts and photos? Digital assets". Tests: module.test.mjs "S11", tests/uo-o3-estate.test.mjs.
