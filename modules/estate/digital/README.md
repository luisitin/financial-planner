# Digital assets  (`estate/digital`)

**Status:** usable (phase 8)
**Purpose:** The online accounts that matter (email, the password manager, phones, photos, online finance, crypto, social media, domains) and how someone you trust could get into each if something happened to you. Never the passwords themselves.

## Inputs
`estate.digital`, `accounts` (crypto balances). Writes `estate.digital[]`: `{ id, kind, name, access: "manager"|"legacy"|"written"|"none", contact, notes }`.

## Outputs
`compute(plan)` -> `{ items[] (with kindLabel, icon, accessLabel, planned, secret), count, planned, missing[] (key kinds without a plan), cryptoHeld, warnings[] }`.

## Rules
- Planned = a way in: in the password manager with emergency access, a legacy contact on the account, or written down in a safe place with a person named who knows where.
- Key kinds: email (it resets every other password) and the password manager always; crypto when Accounts holds any (without the recovery phrase it is lost for good).
- `looksSecret`: notes (or names, or the contact) that look like a recovery phrase (12 to 24 short lowercase words) or a password note (`password:`, `pin =`, `seed:` ...) are flagged with a warning to remove them: the plan is a file on disk and in backups.
- The page names the providers' own legacy features (Google's Inactive Account Manager, Apple's Legacy Contact) as plain facts.

## First view and parts (simple first, 2026-11-13)
`docs/OPTIONAL.md`; opt spec row: class B. The first view keeps "Your digital life" (a shorter lede) and three lines of
"Start here"; the fourth line ("List the accounts here so the executor knows they exist."), what counts as planned, the
key accounts and each kind's tip wait in "How this is worked out" (`how`, "rules and tips"). The add form asks four
boxes; the notes wait under "More details (optional)". "More on this" as questions: Estate documents, Beneficiary audit,
and "What would your family need if something happened to you?" (If something happens to us, which prints this list
without any password). Empty plan: 191 words before, 168 now.

## Tests
`module.test.mjs`: `looksSecret`, nothing listed, what counts as planned (and unknown kinds and access), crypto held with and without a plan; the page on the fake DOM: three lines of Start here, the rest in How this
is worked out, four boxes before More details (optional), More on this; S11 (an account added; the part stays as it was).

## Ideas / not yet
- Done 2026-11-13: the printable list (no secrets) is Reports > If something happens to us.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
Remove goes at once (no pop-up): "Email account removed." with one Undo.

## Form first (usability batch um, track m5, 2026-11-26; p10-10, p10-15)
Nothing sits between the heading and the form: the add form asks What kind and Which one, then the filled Add; How someone could get in (a new one is "No plan yet"), Who and "Notes (never a password)" wait under "More details (optional)" (`moreHeld: false` for a new one). The chosen kind's tip is the help line under What kind and follows the choice (none for Other). The three steps ("Three things to do first") are a shut part under the form (id `start`, kind "item"), word for word. Tests: `tests/um-m5-estate-forms.test.mjs`; `module.test.mjs` "simple first" and "opening Three things to do first writes nothing".

## The answer first (usability review 2026-11-26, job ux-x4: p10-01, p10-06, S17)
With accounts listed, the page opens on a hero whose heading is the answer, one line and one filled step (`firstStep(d)` in
view.js, pure, from compute's `items[].planned`, `count` and `missing`); the two tiles ("0 of 1 Accounts with a plan" beside
"2 Still to plan", which counted an email with no plan both as an account and as still to plan) are gone.
- Heading: one account with no plan, "Nobody could get into <name> yet" (the name typed, else the kind); two or more,
  "Nobody could get into <n> of your <count> accounts yet"; none, but a key kind (`missing`) with no account on the list at
  all, "Someone could get into every account here"; none and nothing missing, "Someone you trust could get into every key account".
- Line: key kinds in `missing` with no account listed, "Also worth adding: password manager." (lower case, "a, b and c");
  else, with an account with no plan, "Tap one to say how someone could get in: a password manager, a legacy contact or a
  note in a safe place."; else "Check them again when you change a password manager or a phone."
- Step: "Plan the way in: <first account with no plan>" opens that row's form in place, as a tap on the row does (writes
  nothing); else "Add your <kind>" opens the add form with that kind chosen; else a filled "Are the will and letter
  written? ›" to Estate documents, whose row then leaves "More on this".
- Each row's mark is words in the app's pill: "has a plan" (green) or "no plan yet" (amber), never "✓" / "to do".
- "More on this", row 3: "If something happens to us" (the page's menu name; was "One packet to print").
The empty page (the hero, then What kind) is unchanged (design log 2026-11-26, "Digital assets opens on the form").
Tests: tests/ux-x4-estate.test.mjs; module.test.mjs (More on this).
