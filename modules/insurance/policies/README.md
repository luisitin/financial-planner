# Policies  (`insurance/policies`)

**Status:** usable (phase 8)
**Purpose:** Every insurance policy you hold on one list: what it pays, what it costs a year, whom it covers, when it ends or renews, and what deserves a second look.

## Inputs
`household.people` (names; who depends on whom), `insurance.policies`. Writes `insurance.policies`.

## Outputs
`compute(plan, { today })` -> `{ items[], count, premiumYearly, premiumMonthly, byPerson[], byGroup[], warnings[] }`.
- `items[]`: the policy plus `kindLabel, icon, group, benefitLabel, personName, premiumYearly, periodLabel, ended, endsSoon, renewsSoon, flags[]`.
- `byPerson[]` (adults only): `{ personId, name, life, disabilityMonthly, ltcMonthly }` from the policies still in force.
- `byGroup[]`: `{ group, label, count, premiumYearly }` for the groups that have a policy in force.

Read by the other insurance pages (life needs, disability, long-term care, property) and by the stress tests.

## Formulas
- Premium a year = premium x payments a year for its period (`core/math/periods.js`: weekly 52, every two weeks 26, twice a month 24, monthly 12, quarterly 4, annual 1).
- Premiums a year (total) = the sum over policies that have not ended; a month = that / 12.
- Ended = an end date before today. An ended policy stays on the list (faded) with a warning until it is removed or replaced.
- Life cover per person = the death benefits of that person's term and whole/universal policies still in force. Disability and care are the monthly benefits.

## Flags
| flag | when |
|---|---|
| through work: it ends if the job does | a life or disability policy marked "through an employer" |
| ends YYYY: is anyone still depending on it then? | a term policy with an end date ahead, in a household with a dependant or a partner |
| renews in N days: a good moment to compare prices | a renewal date within `SOON_DAYS` (60) |
| no ... entered | no benefit amount |

## Edge cases
- A policy with no person belongs to the household ("Household") and counts in no one's cover.
- An unknown kind is treated as "Other".
- Cash value is kept only for whole or universal life.

## Tests
`module.test.mjs`: every kind has a group; an empty plan; premiums a year per period and the ended policy left out; cover per person; the four flags; the 60-day window edge and a single person's term.

## Ideas / not yet
- Read a declarations page (PDF or photo) with the AI and fill the form (the user clicks apply).
- Beneficiaries per policy (estate/beneficiaries will hold them).

Review 2026-11-06 (round 7): the cover tile for the unnamed first adult ("Me") reads "Your life cover" (was "Me: life cover"); typed names read as before, and the "Who it covers" picker keeps the names as labels (core/words.js). Words only (view).

## A landlord kind and "Which home" (round 8 batch 6, landlord-2 and landlord-7, 2026-11-06)
- Kind `landlord` ("Landlord (a home you rent out)", benefit: dwelling cover, group: home, car and liability). A home rented
  to others for "six months or a year" likely needs "a landlord or rental dwelling policy"; a "standard homeowners policy
  may not cover losses incurred while your home is rented out" (Triple-I, "Coverage for renting out your home", read
  2026-11-06). `HOME_KINDS` = home and landlord: the kinds that insure a home's building.
- "Which home" (`accountId`, home and landlord policies only, shown only for those kinds): the Real estate account the policy
  insures; the list says "insures Condo".
- `pairHomes(homes, policies, { lone })`: one pairing for What you own and Auto, home, umbrella: the tie, then names (whole
  words, three letters or more, repeated while it pairs), then list order as each page did before (a policy named for a
  home that already has one is not paired by order). `namesHome(policy, name)`.
- Tests: "batch 6" in `module.test.mjs`.

## Review fixes (round 8 batch 6, 2026-11-06)
- `pairHomes` step 2b, by kind (money 6): when a landlord policy is left after the ties and the names, landlord policies go with
  the homes rented out (`rental: true`: a Rental analysis entry, or the account an unlinked rental of its name probably is) and
  homeowners policies with the others, one to one in order within each group whose counts match. "Rental dwelling policy"
  listed before "Homeowners policy" took Home. With no landlord policy nothing tells them apart, so the order rule is as before
  (every plan without a landlord policy is paired as it was).
- The form (UX 11): a link to one policy (`#/insurance/policies?edit=<id>`, from Auto, home, umbrella's "Go there") opens its
  form once; "Which home" starts on the one home a home or landlord policy's name names, until one is picked.
- Tests: "batch 6 review" in `module.test.mjs`.

## Follow-up, 2026-11-07 (workflow wfu1; tests `tests/followups-*.test.mjs`)
- `pairHomes` tie-break: a landlord policy that names two homes of the same name goes to the one rented out, and a policy named for a paired home is still free for another unpaired home of that name.

## First view (usability review 2026-11-26, p10-01)

With no policy the hero is "What protects you?" and one sentence; the add form shows three boxes, "What kind of
insurance?", "Who is covered?" and "What does it pay if the worst happens?" (worded per kind since the fix round, below), then the filled "Add this policy" (on the first
screen at 390 px). The name (optional: left empty it is "<kind> for <person>", e.g. "Term life for Sam"), which home,
insurer, premium, how often, ends, renews, cash value, through work and notes are under "More details (optional)", shut for
a new policy, as on Legacy. The kind is a list, not chips (ten kinds do not fit chips on a phone).

Fix round (c3 P3, P4, P10, P11): the kind is picked with chips (Life, Disability, Health, Home or renters, Car, Other; Other
shows the full list). The third box is worded for the kind (`BENEFIT_ASK`: "What does it pay if you die?", "Most you would pay
in a year (out-of-pocket maximum) (optional)", "Liability limit, per accident (optional)" ...) and needed only for life,
disability and care (`PAYS_NEEDED`); every other kind saves with a premium alone, as before the review. The landlord line
shows only for Home. No "Premiums a year" tile until a premium is typed; a row with none says "Add what it costs". A new
policy passes `moreHeld: false`, so "Show every box in forms" opens the fold.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
Remove takes the policy off at once (no browser pop-up); the green line names it ("Ana's term life removed.") with one outlined Undo (`ui.removeWithUndo`) that stays until the next change; after it: "Ana's term life is back."

## Who has which insurance (usability review 2026-11-26, batch um m2: p10-07, p10-11, p10-15)
With policies on file the page opens with one sentence on who has which insurance and who has none ("Ana has life insurance
but no disability insurance; Bo has disability insurance but no life insurance."; one unnamed adult: "You have ..."), then a
line per kind of protection ("Life insurance  Ana $250,000 · Bo none", "Disability insurance  Ana none · Bo $3,000 a month";
"Long-term care insurance" only when someone has it), "none" in grey words instead of a $0 tile, the premiums as one quiet
line ("They cost $1,380 a year ($115 a month).") and the one filled button "See how much coverage you need" (Life insurance
needs). The tiles "Premiums a year" and "<name>: life insurance / disability ..." are gone. The page ends with "More on this"
(core/ui/more.js `links`): "What if you could not work for months?" Disability, "Would the home and car policies cover a
lawsuit?" Auto, home, umbrella, "What would a death or an illness do to the plan?" Stress tests (was "What the policies are
for" with two bare names). The empty page, the add form and the list are unchanged. ("cover" is only a verb on screen:
tests/wording.test.mjs.)
- `COVER_KINDS`, `coverSummary(byPerson) -> { kinds: [{ key, label, monthly, rows: [{ personId, name, amount }] }], sentence }`
  (additions; `byPerson` as before). Tests: `tests/um-m2-insurance.test.mjs`; S11 in `module.test.mjs`.

## A link that names a kind (usability batch ur, track r2, 2026-12-07)
- `#/insurance/policies?add=<kind>` (a key of `KINDS`; Auto, home, umbrella's "Add the home policy", "Add the renters
  policy", "Add the landlord policy" and "Add the car policy" carry `home`, `landlord` or `auto`) opens the add form on that
  kind, once per arrival (module variable `addOpened` holds the visit's route object, so a redraw after Save or Cancel does not
  open it again and a second tap on the link does; `opened` does the same for `?edit` by the policy's id), and brings it into view. A kind with a
  chip has that chip tinted; one without (landlord, umbrella, whole, long-term care, other) shows the "Other kinds" list with
  it picked. It writes nothing; an unknown value is ignored; `?edit` wins when both are there; after the save the form does
  not open again at the same address.
- `addKindOf(query)` (compute.js, pure, added) -> that `KINDS` key or null (own keys only, so "constructor" is null).
- Tests: `tests/ur-r2-insurance.test.mjs`.
