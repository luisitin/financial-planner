# Plan critic  (`ai/critic`)

**Status:** usable (phase 10; built by claude-b from codex's idle lane; the review's fixes applied)
**Purpose:** Asks the AI to list the gaps and risks it sees in your plan, each linked to the page where you can fix it.

## Inputs
Plan sections read (`needs`): those the pages it summarises read (household, accounts, income, expenses, goals,
retirement, insurance, estate, assumptions). Writes nothing.
`compute(plan)` takes no parameters; `factSheet(plan, { today })` needs today's date (ages, the health score).
The AI's answer is kept on the page (module state, with the plan's `meta.updatedAt` when asked) until the app closes;
it is never saved.

## Outputs
`compute(plan)` -> `{ ready (an adult in the household), people, adults }`. The fact sheet is built only when the fold
opens or the person asks, because it runs the health score (about a tenth of a second on the family plan).
Also exported: `aliases(plan, { today })`, `accountAliases(plan, { numbered })`, `outsiders(plan)` ->
`[{ name, role }]`, `hideTerms(people, accounts, { keep, outsiders, surnames })`, `hide(text, terms)`, `restore(text, names)`,
`anonymise(plan, { today, outsiders })` -> `{ plan, names, terms }`, `plainWords(text)`,
`partLine(part)`, `papersLine(docs, adultCount)`, `factSheet(plan, { today })` -> `{ lines, names, related, ready }`,
`allowedPages(pages, related)`, `buildPrompt(lines, pages)` -> `{ system, user }`, `findList(text)`,
`readAnswer(text, pages, names)` -> `[{ title, why, page, level }]` or `null`, `cut(text, max)`, `MAX_POINTS`,
`MAX_TITLE`, `MAX_WHY`, `LEVELS`, `KIND_NOUNS`, `ALWAYS_PAGES`, `SOMEONE`, `OUTSIDER`. `ai/explain` and `ai/notes`
use the hiding helpers too; `accountAliases` without `numbered` keeps the older "the credit card", and `hideTerms`
without `surnames` hides first names only, both for `ai/notes`.

## Formulas
No money math: every figure the AI reads was worked out by another page.
- **Hiding names at the source** (`anonymise`): the fact sheet is worked out on a copy of the plan in which
  - each person is their stand-in, by household order, named or not (`aliases`): adults "Adult 1", "Adult 2"...;
    a dependent "Child 1"... when under 18 or with no birth date (`core/math/dates.js` `ageOn`, the rule
    `estate/documents` uses for minors), else "Dependent 1"...; empty entries are skipped;
  - each account is its kind in plain words and a number in plan order (`accountAliases` with `numbered`,
    `KIND_NOUNS`: "credit card 1", "Roth account 1", "401(k) 1", "401(k) 2"; other kinds use their label with a small
    first letter), numbered even when it is the only one of its kind, so a stand-in is never an everyday phrase: with
    "the loan" as a stand-in, the AI's own "the loan on your house" came back as "the loan (Car loan) on your house";
  - goal, income and expense names, the only typed text the pages write into their sentences, go through `hide()`
    (`hideTerms` with `surnames`: "Price family reunion" for Ana Price is "Adult 1 family reunion"),
    with the names of people outside the household the plan knows of too (`outsiders`: the people gifts go to,
    bequests, beneficiaries not in the household, the people an inheritance comes from, digital-legacy contacts,
    contacts), each as "someone outside the household" (`OUTSIDER`) unless the caller gives each its own stand-in.
  The pages then write the stand-ins themselves, so the app's own words ("Will", "Cash cushion", "Retirement on
  track", "A starter emergency fund") are never searched and replaced, and no figure changes (a test checks the
  score and every part's points). A probe that marks every name, label, note and title in the plan finds only goal
  names in the sheet.
- **Hiding typed text** (`hideTerms`, `hide`): first people's whole names and the outsiders' whole names, longest
  first, so "Zelle to Ana Quintero" (an aunt) becomes "Zelle to someone outside the household" and never "Adult 1
  Quintero"; a household name wins over an outsider's. Then each person's first name: its first word, and the parts
  of a hyphenated one ("Mary" and "Kate" of "Mary-Kate"). With `surnames` (the fact sheet's copy, and `ai/explain`'s
  copy and question) every other part too: middle names, surnames, a hyphenated word whole and each of its parts
  (2 or more letters; not a particle or suffix such as de, da, del, van, von, der, la, le, Jr.; not someone's whole
  name), longest first. Without it (`ai/notes`, which reads payees out of a spoken note) a shop that shares a
  surname stays a shop: "Paid Price Chopper" for Ana Price is sent as said, never "Paid Adult 1 Chopper". A name or
  a part two people share (a family name) becomes "someone in the household". Then account names (2 or more letters;
  not one that is a person's name, says nothing more than its kind such as "Mortgage", or is also a goal's name such
  as "Emergency fund", so that goal keeps its meaning). People's names are swapped before account names, so an
  account named "Cy" cannot turn "Cy's college" into an account. Surnames are hunted for in typed text only: Price,
  King or Young are everyday words in the app's own sentences, which never go through `hide()`.
  How a term is found: on the text with its accents dropped (NFD, marks removed, both sides), so "Jose" and "JOSE"
  are José and "ZOE" is Zoë (bank text is mostly plain capitals), while the rest of the text keeps its accents; whole
  words in any alphabet with the `u` flag (`(?<!\p{L})...(?!\p{L})`: "Jo" is not found in "Joël", but "Bo2" and
  "Bo_car" are Bo, a stand-in next to a digit getting a space, "Adult 2 2 car"); any run of spaces (non-breaking ones
  too) between a name's words, so a name stored as "Ana  María" is still found; any of ' ’ ‘ ʼ for an apostrophe
  (the iPhone types ’); any letter case; text normalised to NFC. Two parts of one person's name in a row ("Ana
  María's") give one stand-in, "Adult 1's".
- **Putting names back** (`restore`): in the AI's answer, any letter case, whole words with a digit or "_" counted as
  part of a word (so "Adult 1" is not found in "Adult 12"), one pass, the name inserted as it is (a "$" in a name
  stays a "$"): "Adult 1" becomes the person's name; an account's stand-in keeps its words and gets the account's
  name after it ("credit card 1 (Visa card)"); any other stand-in (`ai/explain`'s "Payee 1", "home 1") becomes the
  name, and one that ends in capital letters (`ai/explain`'s rooms, "room A") only with those letters in capitals as
  written: "room a bit lower" or "tag a payment" in the AI's own words is never taken for a stand-in. Unnamed people, and
  accounts whose name says nothing more than the stand-in, stay as they are. The fold shows the key on screen only
  ("On this page Adult 1 is ...").
- **The fact sheet** (`factSheet`), one line each:
  - the household: each person's stand-in and age today (birthday-aware, `ageOn`), the filing status and the state;
  - the health score (`overview/health-score`): the score and band, then each of its seven parts with its status
    ("fine", "needs attention", "a problem", "not known yet"), what it found and what would fix it ("Could still
    improve" for a part that is fine, "To fix" otherwise; a leading "Still to do:" is dropped) (`partLine`);
  - the next-best-action steps (`overview/next-best-action`) marked "do now" or "check", with their detail;
  - the will and other legal papers (`estate/documents`, `papersLine`): how many of the required ones are done, then
    what is missing for whom ("Missing for each adult: ...", "Missing for Adult 2: Will.", "Missing for the
    household: Guardian for the children."; "HIPAA release" reads "Medical records release (HIPAA)"), then its
    warnings.
  A page that fails is left out; nothing else from the plan is sent.
  `related`: the pages those lines link to (the parts' and the steps' `go`) plus `ALWAYS_PAGES` (the documents
  checklist, the health score, next best action).
- **Plain words, for now** (`plainWords`): a few of the health score's builder phrases are said plainly in the sheet
  ("of gross income" -> "of pay before tax", "earns these points back fastest" -> "first helps most", "The plan can
  carry about $X a month against the $Y it plans" -> "In retirement your savings could pay about $X a month; the plan
  needs $Y", "(Goals)" -> "(see the Goals page)", "things the score leans on" -> "things the score needs", "assumptions
  looked over" -> "the app's guesses for inflation and investment growth looked over", the stress-test sentence ->
  "the Stress tests page shows how short each one is"). The better fix is at the source, in
  `overview/health-score/compute.js` (asked of its owner); a phrase that is no longer there is simply not found.
- **The question** (`buildPrompt`): the facts and the pages the AI may point to: built pages (usable or partly
  built), turned on, not this one, and only the `related` ones (about ten, key, title and purpose; the whole list of
  140 pages was most of a 24,000-character prompt). It asks for a JSON list of at most 8 points
  `{ title, why, page, level: high | medium | low }`, most important first, using only the facts and the stand-ins'
  words exactly as written, number included ("credit card 1"), no invented numbers and no named products. Sent with `options: { num_ctx: 8192 }`, which both routes pass to
  Ollama (the server's `/api/ai/chat` and the direct call), so a small default context window does not cut off the
  instructions and the facts.
- **Finding the list** (`findList`): a reasoning model's `<think>...</think>` (or everything up to a lone
  `</think>`) and ``` fences dropped; then the whole reply as JSON (a list, an object holding a list, or one point);
  else the first bracketed list that parses, scanning each "[" (at most 20) to its matching bracket while skipping
  brackets inside quoted text, so "[main]" in prose or "]" inside a title does not break it; `[[...]]` unwrapped.
- **The answer** (`readAnswer`): a plain string counts as a title; points without a title, and repeats (any case, as
  the AI wrote them), are dropped; a title or "why" that is not text becomes no text (a list of strings is joined);
  a page not in the allowed list becomes no page (the point stays, without a button; "#/" and spaces around a key are
  forgiven); a level other than the three (any case; never an inherited name like "toString") becomes "medium";
  text is cut to 200 characters for a title and 600 for why, on whole characters with "…"; at most 8.
  `[]` means the AI found nothing to flag; `null` means there was nothing readable (no list, or no usable entry).
  Levels in words: "Do now" (amber), "Do soon" (accent), "When you can" (grey).
- The answer is labelled as the AI's opinion, not checked by the app; the model's name, when the provider gives it,
  is a small line under the list; when the plan changed after asking, the page says so.

## Behaviour (view)
- The fold "What the AI will read" says accounts are called by their kind and a number ("credit card 1"), as the fact
  sheet names them and as on Explain a page.
- One question at a time: the button is disabled from the first tap ("Checking the AI helper…", then "Reading your
  plan… this can take a minute"). A re-render while asking shows the disabled button and redraws when the answer
  comes. A render that is no longer on screen never redraws (`shown` counts renders and leaves; the shell's
  `#content` is shared by every page), so leaving the page while the AI thinks is safe.
- Messages wait in module state (`pending`) and show on the next render (AGENTS.md). "What the AI will read" stays
  open across the redraw when the person opened it.

## Edge cases
- No adult in the household: a hero pointing to People.
- The AI helper off, running with no model, without the model it is set to use, or not answering (`aiHealth()` from
  `modules/ai/health.js`, checked on the tap; it sees a missing model, which `ai.status()` did not): one notice with one
  true line for the state this device is in (`downWords()`, the same words as Ask the plan: "This device has no AI
  helper set up." on a phone with no computer; "Your computer cannot be reached right now, and the AI helper works
  through it." when a saved computer does not answer; Settings' own line otherwise), the outlined "Open Plan health
  score" and "Open <the spare-money page's registry title>", an outlined "Open Settings" only when Settings on this
  device can fix it, and the how-to folded under "How to switch it on" (p11-assistant-down, 2026-11-26). Grey for a
  phone with no helper and for turned off, amber otherwise. `message()` is exported for the tests; its "unreadable"
  branch reads the module's `result`.
- The AI did not answer (an error): a plain sentence, Open Settings, and the technical text cut to 200 characters
  behind "Show details" (the owner's choice for errors, design log 2026-09-15); the raw error goes to the console.
- An answer with no readable list: "came back jumbled"; an earlier list stays on screen.
- An empty list: "The AI found nothing to flag", in green, with the reminder that the health score checks the same.
- A point naming a page that does not exist or is turned off: kept, without a button.
- Two people with the same name, an unnamed person, a dependent of 18 or more, an empty entry in People: see above.
- A provider other than your computer (Settings): the same fact sheet goes there; the fold's note says so.

## Not hidden (known)
- Goal names other than the names the plan knows in them (a place, a company, someone outside the household whom
  the plan does not list, or only their first name); the fold says goal names go as typed. Nicknames ("Cy" for
  "Cyrus") are not hunted for either.

## Tests
`module.test.mjs` (23): stand-ins for people (order, unnamed, Child or Dependent, empty entries) and accounts
(kinds, numbering, always numbered in the copy, "the loan on your house" left alone); hiding typed text (Joël, Zoë's,
Anaïs, a separate accent mark, lower case, full and first names, a one-letter name, shared names, an account named
like a person, its kind or a goal, "$" in a name; Jose and JOSE for José, ZOE for Zoë, Bo2 and Bo_car, a double
space, Mary-Kate, the curly apostrophe, middle names and surnames with `surnames`, a hyphenated surname, particles and
"Jr." left, a shared surname; without `surnames` first names only, "Price Chopper" left as said; the fact sheet's
copy hiding a surname in a goal name);
people outside the household (the list, an aunt sharing a first name, a household name winning, goal names in the
copy, the terms handed back); putting names
back ("adult 1", "$&" and "$'" in names, "Adult 12", accounts with brackets, "room A" but not "room a bit", "payee 1"
but not "payee 12", an account ending in IRA in any case); the family's fact sheet (exact household
line with Bo still 37, health parts, "Could still improve", legal papers per person, the warning); no person or
account name (escaped, whole-word) and no id of any record; the marker probe (only goal names go as typed); the same
score on the copy; Will, A, accounts named Cy, Retirement, Cash and Debt; full names and goals naming people and an
account; same-named, unnamed, 78-year-old and empty people; three cards; the papers line; plain words; the related
pages; the question; finding the list (prose brackets, an object of lists, `<think>`, fences, nesting, brackets in
quotes, one object); reading answers (order, pages, levels, names back, repeats, strings, odd values, empty vs
unreadable, at most 8); cutting on whole characters; readiness.
The view's one-at-a-time and leave-the-page behaviour is checked by driving the page (`tools/drive.mjs` with a
stand-in AI that answers late), not by a unit test.

## Ideas / not yet
- Show which fact each point rests on.
- Let the person mark a point as handled, so a later run says what changed.
- Optionally let goals go as "Goal 1 (education)"... for a household that chose an online AI service.

Review 2026-11-06 (round 7): the stand-in key ("On this page Adult 1 is you, Adult 2 is your spouse, ...") says you/your for the unnamed first adult ("Me") and "your spouse" for the unnamed partner; typed names read as before (core/words.js; view only). Not changed: `restore` puts the real name back into the AI's answer, so an answer can still read "Me has ..." (verbs cannot be fixed by swapping a word).

Round 8 (2026-11-06, item 3): Next best action's goals step now comes right after costly debt, so on the family plan the Japan trip waits a one-month turn: the fact sheet's Goals line reads "Emergency fund, Replace Adult 2's car, Child 1's college need more each month (see the Goals page). Japan trip: saving for it starts in November 2026, when its turn comes on Next best action." No change to this page's compute.

## No score yet (usability review 2026-11-26, c3 fix G1)
While the Plan health score page shows "No score yet" (its `notYet`, or `scored` false), the fact sheet says "Plan health
score: not worked out yet (...)" and gives no number, so the helper never quotes a score the page withholds.
