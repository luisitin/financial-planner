# Auto, home, umbrella  (`insurance/property`)

**Status:** usable (phase 8)
**Purpose:** Whether the home, car and umbrella cover is enough for what you own: the home insured for the cost to rebuild, the liability limits against the net worth a lawsuit could reach, an umbrella when it makes sense, and the deductibles against the cash.

## Inputs
`accounts` (net worth, retirement accounts, homes: type `property`, cars: type `vehicle` or a loan named for a car), `insurance.policies` (kinds `home`, `auto`, `umbrella`). Writes three optional fields on a home policy (`rebuildCost`, `liability`, `deductible`) and `deductible` on an auto policy. A home policy may carry `accountId` to pair it with a home when there are several.

## Outputs
`compute(plan, { today })` -> `{ netWorth, exposed, shielded, ownsHome, homes[], auto, homeLiability, homeLiabilityKnown, umbrella, inCar, atHome, suggestedUmbrella, umbrellaCost, deductibles, checks[], hasAny }`; each check `{ id, ok: true|false|null, title, text, go }`.

## Formulas
- Shielded = 401(k) balances (ERISA plans are out of creditors' reach) + min(IRA and Roth balances, `IRA_LIMIT` $1,711,975: the bankruptcy cap for IRAs, 11 U.S.C. 522(n), adjusted April 1, 2025). Exposed = max(0, net worth - shielded). Homestead exemptions (state law) are not counted.
- Home: dwelling cover / rebuild cost; "ok" from 100%, "low" from `COINSURANCE` 80% (the coinsurance clause: below it most policies also cut partial-loss payments), "under" below. Without a rebuild cost the page explains that the sale price includes land.
- Car: liability per accident (the policy's benefit) against `AUTO_MIN` $300,000 (the common 100/300/100 advice).
- Liability: in a car accident = car limit + umbrella; at home = home liability (`HOME_LIABILITY_DEFAULT` $100,000 when not entered) + umbrella. Protected when the weaker of the two >= exposed.
- Umbrella suggested when there is none and exposed > the higher underlying limit: rounded up to `UMBRELLA_STEP` $1,000,000; cost (`umbrellaCost`) $150 to $300 a year for the first million, about $75 more for the second and $50 for each one after (Insurance Information Institute, "Liability and safety tips for dog owners", read 2026-10-31). An umbrella on file is checked against what insurers usually require underneath (`UMBRELLA_UNDER`: $500,000 per accident on cars, $300,000 on the home).
- Deductibles: the sum of the home and car deductibles entered against usable cash (Emergency fund's "now"); with three times that in cash, a higher deductible is suggested.

## Edge cases
- No home and no home policy: renters insurance is suggested (compute). The view leaves that check out on a plan with no
  account and no person (`plan.accounts` and `plan.household.people` both empty): nothing there says where anyone lives.
- Several homes: paired with home policies by `accountId`, else one to one when the counts match.
- A car is recognised from a `vehicle` account or a loan whose name mentions a car.

## Tests
`module.test.mjs`: an empty plan, the shielded and exposed amounts (with the IRA cap), the family's checks, the rebuild statuses, the umbrella suggestion and its price, the car checks, the deductibles.

## Ideas / not yet
- State minimum car limits and uninsured-motorist cover; flood and earthquake (not in standard home policies).
- Homestead exemptions by state; renters' contents value against the belongings.

## One figure per phrase, and a rented-out home (round 8 batch 6, landlord-7, 2026-11-06)
- **"A lawsuit could reach"** is only `exposed` (net worth less retirement accounts). What the policies leave over is
  `uncovered` = max(0, exposed − `liabilityCover`), `liabilityCover` being the weaker of the car and home cover. The tile
  reads "Not covered by your policies: $218,000 — of the $318,000 a lawsuit could reach (what you own outside retirement
  accounts), after $100,000 of liability cover"; the check reads "$218,000 of what you own is not
  covered". The landlord: net worth 618,000 − 401(k)s 300,000 = 318,000; home liability 100,000 (assumed, none entered) <
  car 250,000; 318,000 − 100,000 = 218,000. The tester's unsourced "commonest lawsuit" is left out.
- **The rental check** (`rented[]`, a check `rental-<id>` per rental on Rental analysis): its policy is the one paired with
  its Net worth account (or the account of its name), else a home or landlord policy whose name names it. Landlord kind:
  fine; homeowners kind: "Condo is rented out: it needs a landlord policy" (set its kind if it already is one); none: "has no
  policy on file". Source: Triple-I, "Coverage for renting out your home" (read 2026-11-06): a lease of "six months or a
  year, you will likely need a landlord or rental dwelling policy"; it covers "physical damage to the structure", "includes
  liability coverage" and most "provide coverage for loss of rental income". With an umbrella on file: "Tell your umbrella
  insurer about Condo too: an umbrella pays only after a policy under it has paid" (Triple-I, "Should I purchase an
  umbrella liability policy?", read 2026-11-06: a "personal umbrella policy goes into effect after the underlying policy
  coverage is exhausted"; it lists "renting out a property you own" among the reasons for one). That the umbrella "must
  list" the rental was not found in a primary source, so the page asks the person to tell the insurer instead.
- Landlord policies count with home policies (dwelling cover, liability, deductibles, the Policy terms fold).
- Pairing: `insurance/policies` `pairHomes` (a lone home still takes the first of several policies, as before).
- Tests: "batch 6" in `module.test.mjs`.

## Review fixes (round 8 batch 6, 2026-11-06)
- A rented-out home's policy is What you own's (balance/assets `homes`: the same rows and the same `pairHomes`), so the two
  pages cannot disagree (money 6: the condo only on Rental analysis, insured by "Acme rental dwelling" there, had "no policy on
  file" here). The accounts' own pairing passes `rental` for a home rented out, so a landlord policy goes with it before list
  order.
- The home side of the liability check (money 8): a home or landlord policy's liability cover is for its own home, so the
  weakest of the landlord policies counts, against the homeowners policies' highest (as before this batch for homeowners
  policies alone): home 100,000 and the condo's landlord 1,000,000 gives 100,000, so $218,000 of $318,000 is not covered.
- The tile (money 7): "(your net worth outside retirement accounts)"; "what you own outside retirement accounts" is $718,000
  on the landlord plan, not the $318,000 it labelled.
- A rented-out condo (association dues above 0, UX 8): the master policy "generally" covers "the exterior/structure of
  buildings", and a unit owner's policy "may only cover the interior of the unit and its contents" (Maryland Insurance
  Administration, Condominium insurance FAQs, insurance.maryland.gov/Consumer/Pages/condo/faqs.aspx, read 2026-11-06). Its
  landlord check says the building is usually on the association's policy, and its home check, with no rebuild cost entered,
  asks what the policy covers inside the unit instead of the cost to rebuild the building. The landlord policy's terms say
  "liability: if someone is hurt there and sues" (not "coverage E").
- The umbrella checks name the rentals' landlord policies among those underneath it (UX 12).
- "Go there" on a rental insured by a homeowners policy opens that policy's form (`query: { edit }`, UX 11).
- Tests: "batch 6 review" in `module.test.mjs`.

## Follow-up, 2026-11-07 (workflow wfu1; tests `tests/followups-*.test.mjs`)
- The lawsuit check's title uses the tile's base: "$218,000 of your net worth outside retirement accounts is not covered" (or "of your net worth" with no retirement accounts).

## Gaps, suggestions and links in plain words (usability review 2026-11-26, batch um m2: p10-08, p10-11, p10-15)
- Each check starts with a small dot drawn by this page (scoped `.pr-ic`, the app's green and amber): amber for a real gap
  (`ok: false`), green for a good one, quiet grey for a note (`ok: null`) and for the suggested umbrella. No emoji carries
  meaning any more (they looked different on every phone). The dot has a spoken name ("needs a look", "fine", "worth knowing").
- The suggested umbrella reads as one: "Worth adding: an umbrella policy of $1,000,000" (view only; `checks[].title` is unchanged).
- Each link says what it does instead of "Go there": "Add the home policy", "Add the landlord policy", "Change its kind on
  Policies" (the one that opens the policy's form), "Add the renters policy", "Add the car policy", "Add the car's liability
  limit", "See your cash". Policies cannot yet be opened with a kind already chosen, so they open Policies.
- One filled button on each first view: with nothing on file the hero's "Add your policies" (the hero is two sentences now; its
  third line, the same advice as the checks, is gone); with policies on file the first gap's own step under the headline ("Add
  the home policy"), whose link in the list is then not drawn twice, else "Change your policies".
- The page ends with "More on this" (core/ui/more.js `links`): "What policies do you have?" Policies, "What could a lawsuit
  reach?" Net worth. `module.test.mjs` has the S11 test; `tests/um-m2-insurance.test.mjs` pins the words. The page's entry in
  `tests/first-view.known.json` is gone: 158 words with a plan and 88 empty, both within the budget.

## Links that open the right form; "deductible blank" (usability batch ur, track r2, 2026-12-07)
- The words of every link stay as they were; where they lead now carries the kind: every `home-` check and `renters` go to
  `#/insurance/policies?add=home`, a `rental-` check without its own query to `?add=landlord`, `auto` with no car policy to
  `?add=auto`; "Add the car's liability limit" goes to `?edit=<id>` of the one car policy Policies' compute counts as
  current (not ended), and stays plain with two or more. A check's own `query` (`{ edit }`, "Change its kind on Policies")
  wins. The first gap's filled button carries the same address. compute.js and its checks are unchanged.
- "Policy terms" status: "rebuild cost or liability missing" first (as before), else "deductible blank" when any policy in
  the fold has no deductible (0 counts as a figure), else "all entered".
- Tests: `tests/ur-r2-insurance.test.mjs`.

## The answer as the headline (usability review 2026-11-26, batch ux track x1: p10-01, p10-02, p10-03)
- With a car, home or landlord policy on file the page opens on a hero (`card accent hero`), no tiles:
  - `uncovered` > 0.5: "A lawsuit could reach $28,100 more than your insurance covers". `uncovered` = max(0, `exposed` −
    `liabilityCover`): what a lawsuit could reach (net worth less the retirement money out of a creditor's reach) less the
    weaker liability coverage (car limit + umbrella against home limit + umbrella). Otherwise "Your liability coverage is
    enough for what a lawsuit could reach" (not "more than": the two can be equal, or the reach $0).
  - The line under it: "It could reach $128,100, your net worth outside retirement accounts; your liability coverage is
    $100,000, the lower of car and home." ("your net worth" with no retirement money; "the lower of car and home" only with
    both). With a home or landlord policy whose limit is blank (`homeLiabilityKnown` false) it adds "The home policy's limit
    is taken as $100,000 until you enter it under Policy terms." (`HOME_LIABILITY_DEFAULT`). At most 40 words: the "lower of"
    clause goes first if it would be longer.
  - Only an umbrella (no car and no home policy): compute counts no liability coverage under it (`liabilityCover` 0), so the
    headline is "A lawsuit could reach $X; no car or home policy is on file" over "Add the car or home policy, so this page
    can check what stands in the way." (`exposed` > 0.5), else the covered headline.
  - Under it the same one filled button as before: the first gap's step, else "Change your policies".
- "The checks" leaves out the `liability` check (the headline says it); its text, compute's words whole, is in the shut part
  "How this is worked out" (core/ui/more.js kind `how`, status "net worth and limits"), drawn after the checks only when
  there is a liability check. The grey "Worth adding: an umbrella policy ..." row stays in the list.
- "Policy terms" is an item part (kind `item`, its forms and Save unchanged, built shut). Status: "home figures blank" (a
  home or landlord policy without its cost to rebuild or liability limit), else "deductible blank", else "all entered". It
  stays shut after a Save; the green line "<policy> saved." confirms it. Opening a part writes nothing.
- Both parts are rows of one parts card (`parts()`), before "More on this". compute.js is unchanged.
- Tests: `tests/ux-x1-property.test.mjs`; `module.test.mjs` "opening ... writes nothing".
