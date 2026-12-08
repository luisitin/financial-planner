# Asset register  (`balance/assets`)

**Status:** usable (phase 10; built by claude-b from codex's idle lane)
**Purpose:** Lists your home, cars and belongings with what you paid, what each is worth now and which policy covers it.

Homes, cars and other assets are read from where they already live: the accounts on Net worth (`balance/net-worth`)
and the details on Home (`property/home`), Rental (`property/rental`) and Car costs (`property/vehicles`), which stay
where they are changed. Belongings (a home inventory for an insurance claim) are kept here, in the new optional
`belongings` section, and are not added to net worth: most belongings cannot be sold for anything like what they cost (a choice for this page,
noted here). Something worth counting can be added on Net worth as an "Other
asset", and it shows here under "Other things you counted".

## Inputs
Plan sections read (`needs`): `accounts` (types `property`, `vehicle`, `other_asset`), `property` (`purchasePrice`,
`purchaseDate`, `loss`, `kind`, `name`, `value` without an account), `insurance.policies` (kind, name, accountId),
`belongings`. Writes (`writes`): `belongings`.
Parameters accepted by `compute(plan, params)`: `today` (YYYY-MM-DD).

A belonging: `{ id, name, kind (KINDS), room, bought (YYYY-MM-DD or ""), paid, value (your figure or null), valuedAt,
life (years it lasts, null = keeps its value), policyId ("" = none), listed (named on the policy), details (make,
model, serial number), proof (where the receipt and photos are), updatedAt }`.

## Outputs
`compute(plan, { today })` -> `{ homes, cars, carPolicies, others, items, totals: { counted, homes, cars, others, paid,
worth, uncovered, uncoveredCount }, checks: [{ id, text, go }], policies, lastChanged, empty }`.
Also exported: `worthNow(item, today)`, `saveBelonging(draft, item, today)`, `removeBelonging(draft, id)`, `KINDS`,
`COVERS_THINGS`.

## Formulas
- **Counted in your net worth** = Σ the Real estate, Vehicle and Other asset account balances (`countedBalance`, the
  way Net worth counts them). A home or car on a property page with no account is listed with its own value but not
  counted.
- **A home's change** = value − what you paid; **a year** = (value ÷ paid)^(12 ÷ months owned) − 1 (`growthRate` from
  `property/home`, a compound yearly rate; none under 12 months).
- **A car loses a year** = value × its yearly loss: the car's own `loss`, else `property/vehicles`' default of 12% (a
  rough average named there).
- **A belonging's worth now** (`worthNow`):
  - your own figure (an appraisal, or what one sells for used) when you gave one;
  - else, when it has years it lasts and a day bought: paid × (1 − years owned ÷ years it lasts), never below 0
    (straight-line wear, the even share a year); years owned = days since bought ÷ 365.25; it loses paid ÷ years it
    lasts a year until it reaches 0;
  - else what you paid (it keeps its value, or there is no day to count from).
  This is a rough stand-in for "actual cash value", what a policy that takes off wear and age pays (NAIC, *A
  Consumer's Guide to Home Insurance*, https://content.naic.org/sites/default/files/publication-hoi-pp-consumer-homeowners.pdf;
  read 2026-10-31). Insurers use their own tables; the page says so.
- **Years it lasts**, the examples per kind: electronics 5, clothing 5, sports gear 8, appliances, furniture and tools
  10, instruments 15; jewelry, art, collectibles, silver and furs, guns and "something else" keep their value. Round
  examples chosen for this page, not from a source; the form fills them in and the person changes them.
- **Not covered** = Σ worth now of belongings with no policy picked.
- **The policy for a home**: one tied to the home's account (`accountId`), else paired one to one in order when the
  numbers of homes and home policies match, else the only home policy when there is one home: the same pairing as
  `insurance/property`. Belongings take a "home or renters" or "other" policy (`COVERS_THINGS`); a new one starts on
  the only such policy when there is one.

## Things worth a look
- A home with no policy; cars with no car policy (both link to Policies).
- Belongings with no policy picked (named when three or fewer).
- Jewelry, art, collectibles, silverware and furs, or guns on a policy but not listed by name: a standard home or
  renters policy pays only a small amount for these unless each is listed (an endorsement, floater or schedule).
  Triple-I, *Homeowners Insurance Handbook* (2023,
  https://www.iii.org/sites/default/files/docs/pdf/2023_triple-i_homeowners_insurance_handbook.pdf) names jewelry,
  silverware, collectibles and furs; NAIC, *My Insurance Doesn't Cover What?*
  (https://content.naic.org/article/consumer-insight-my-insurance-doesnt-cover-what) adds stamps, coins, guns and
  antiques; both read 2026-10-31. No dollar limit is shown: it differs by policy and the person's own policy says it.
- Belongings with no note of where the receipt or photos are: an insurer pays for what you can show you owned; an
  inventory lists brand, price, date, model, serial number and receipts, with photos (Triple-I, *How to create a home
  inventory*, https://www.iii.org/article/how-to-create-a-home-inventory, read 2026-10-31).

## Edge cases
- Nothing at all: a hero with "Add your first belonging" and a link to Net worth for a home or car; no zero totals.
- The add form is open while the list is empty; with belongings it folds behind "+ Add another belonging".
- The add form (batch ue, p3-assets-kind-default, p3-assets-form-long, 2026-11-26): four boxes first (What it is, Kind, What
  you paid, Day you bought it); the other seven under "More details (optional)", shut for a new belonging. Kind starts on
  "Choose one" and must be picked; leaving the name box while it still says "Choose one" fills the kind the name points to
  (`guessKind` in view.js: whole words such as sofa, couch, table -> Furniture; laptop, phone, tv -> Electronics; ring, watch
  -> Jewelry; nothing sure -> no kind), with that kind's years. A saved belonging's form keeps its kind. "Worth a look" shows
  three rows and folds the rest when there are six or more; "How this is worked out" is the page's one "how" part.
- A future day bought, or a price below zero: refused with a notice. A day in the future never counts as an age.
- An unknown kind is saved as "Something else"; years it lasts of 0 or blank mean it keeps its value.
- A figure of your own is dated the day you typed it (kept when you change something else).
- A policy that was removed: the belonging shows "No policy picked".
- No home or renters policy on file: the policy list says so, and the check links to Policies.

## Tests
`module.test.mjs` (6): worth now (the straight line to the day, past its years, your figure, keeps its value, no day,
a future day, nothing, a zero figure); homes (change, yearly rate, the policy by account and by pairing, a rental with
no account not counted); cars (own loss and the 12% default, car policies); belongings (order, flags, totals, checks,
named checks, the policy list, listing clears the flag); checks for uninsured homes and cars and the empty plan;
saving and removing (cleaning, replacing by id, dates, the kinds).

## Ideas / not yet
- A photo per belonging (needs file storage on the PC server, not the plan).
- Print the inventory as a single sheet for the insurer.
- Compare the belongings' total with a renters policy's contents cover.

## The condo once, insured by its own policy (round 8 batch 6, landlord-2, 2026-11-06)
- **Pairing** (`insurance/policies` `pairHomes`, shared with Auto, home, umbrella): a policy tied to the home ("Which home"
  on Policies), else one whose name holds the home's name as whole words and names no other home left ("Condo landlord
  policy" for Condo), else the rest one to one in list order as before. Home and landlord policies count. The tester's plan
  (Home and Condo on Net worth, the condo also on Rental analysis) had three rows against two policies, so none paired and
  all three said "No policy on file"; now Home → Home policy, Condo → Condo landlord policy.
- **A rental only on Rental analysis** is `counted: false`; with a Net worth account of its name (`twin`, property/rental
  `running.js`) it takes that account's policy, raises no "no policy" check, and the row asks "If it is this rental, link
  them" (one tap); without one, "Only on Rental analysis: not in your net worth yet" with "Add it to net worth" (property/rental
  `addToNetWorth`).
- **The total says what it leaves out** (`totals.left`): "counted in your net worth; not Condo ($260,000), which is only on
  Rental analysis". A row with a twin is not named there (it is probably the account already counted).
- Tests: "batch 6" in `module.test.mjs`.

## Review fixes (round 8 batch 6, 2026-11-06)
- The same home twice (UX 1: "No, add it as its own" on Rental analysis listed Condo at $260,000 twice): two Real estate
  accounts of one name (letter case and spaces aside) and one value, to the dollar, give the check "Condo is listed twice on
  Net worth, at $260,000 each. If they are the same home, remove the extra one there." (`dup-<id>`, to Net worth).
- A rental only on Rental analysis with no account of its name has `maybe`: the accounts named otherwise that may be it
  (property/rental running.js `candidateAccounts`, never the home you live in). Its row then says "Net worth may already list
  it under another name (...): answer on Rental analysis", with that link in place of "Add it to net worth", and the tile says
  it "may not be in your net worth yet" (UX 2).
- Pairing: a home rented out (its entry, or a twin's account) is passed to `pairHomes` as `rental`, so a landlord policy goes
  with it before list order (money 6). A home rented out also carries its policy's `kind`; one on file as a homeowners policy
  reads "(on file as a homeowners policy: check its kind on Policies)" (UX 11). Other rows are as before.
- Tests: "batch 6 review" in `module.test.mjs`.

## Follow-up, 2026-11-07 (workflow wfu1; tests `tests/followups-*.test.mjs`)
- Two homes of one name (a home and a rental both "Condo"): the landlord policy goes to the rental row and the home policy to the home (`pairHomes` tie-break), so "No home insurance on file" no longer shows for a home that has one. "Linked: Condo on Net worth is this rental, counted once." when the names match (`linkedWords`).

## Links that open the form they promise (2026-11-11, claude-g)
Its "Add ..." / "Update this balance" button opens Net worth with that form open and a way back (`?add=`, `?edit=`, `?back=`; see balance/net-worth README). DP-3, B4.

## Remove with Undo (batch ue, p3-nw-delete-no-undo, 2026-11-26)
Removing a belonging happens at once, with no pop-up: a green line "Sofa removed." with Undo stands where the row was ("Sofa is back."). Built with today's kit: `ui.undoable` + `ui.notice("ok", words, { undo })`, as cashflow/expenses does.

## One answer, each gap said once (batch va, track a2, 2026-12-07; p3-assets-register, p3-empty-pages-heading-sentence)
- Empty: "Nothing listed yet" / "List your home, your car and the things in your home; if there is ever a fire or a break-in,
  this list is what your insurer will ask for." The words that left the sentence start "How this is worked out" ("Each
  belonging is listed with what you paid, what it is worth now and which insurance covers it."), which the empty page now
  draws too, shut, after its buttons.
- The "Your belongings" tile is drawn only once a belonging is listed (the "None listed" tile went; the card below says so).
- A home's "No policy on file" pill and a car's "No car insurance on file" pill are drawn only when "Worth a look" does not
  show that check in sight (ids `home-<accountId or entryId>` and `cars`; in sight = the rows `core/ui/more.js` `rest()`
  shows: the first three, or all when fewer than three would fold). "Insured by ..." stays on a row with a policy.
- Not done: a filled "Add a home insurance policy" in "Worth a look": the empty belongings list's open form already holds the
  one filled button (R20).
- Tests: `tests/va-a2-own-pages.test.mjs`.
