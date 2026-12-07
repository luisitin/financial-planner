# Refinance  (`debt/refinance`)

**Status:** usable (phase 4)
**Purpose:** Whether a refinance offer pays: the new payment, when the closing costs are earned back, and the interest either way.

## Inputs
Plan sections read (`needs`): the mortgage (through the Mortgage page compute), `debtPlan.refinance` (`{ rate, termYears, closingCosts, yearsStaying }`, and the optional `offers` and `keep` of "Two offers side by side" below). Writes: `debtPlan.refinance`.
`compute(plan, { today, rate, termYears, closingCosts, yearsStaying })`; `twoOffers(plan, { today, offers, keep })`.

## Outputs
`current`, `offer` (payment, months, totalInterest), `monthlySaving`, `breakEvenMonths`, `yearsStaying`, `interestWhileStaying` (current, offer), `netWhileStaying`, `verdict`, `extraYears`, `needsOffer`, `hasData`, and `costsMissing: true` only when the closing-cost box is blank (below).

## Formulas
- New payment: `pmt(rate/12, term months, balance)`; whole-loan interest from `amortization`. When the mortgage page splits tax and
  insurance out of today's payment (`mortgage.escrow`, while the balance or payment is our guess; 2026-11-07), the same amount is
  added to the new payment, so `monthlySaving` = today's principal and interest less the new one, and the interest while staying
  is worked from the loan parts only (`current.toLoan`, `offer.toLoan`). A plan with its own payment and balance: escrow 0, nothing moves.
- Break-even months = closing costs / monthly saving (null when the payment does not fall).
- Interest while staying: month-by-month interest for the years you expect to keep the home, both loans, same start balance; net = current interest - offer interest - closing costs.
- Verdict: worth it when the net beats half the closing costs and 500; close call when positive; not worth it otherwise.

## Tests
`tests/debt-pages.test.mjs`, `module.test.mjs` (the two offers: every formula, the worked example, each sentence case and
each line under an offer, the invariance of `compute()` over every invented household, the first view, the part's labels
and its one outlined Save, the hero with saved offers, the working copy saved only by "Save these offers", the green line
said once, a missing rate held at its box, a credit above the costs, S11). Share (item 33): the list and its round trip,
a sender plan full of invented names and balances (and its two saved offers) whose link holds none of them, the other
household's answer equal to `compute()` with its own mortgage, unknown and malicious keys counted, nothing saved without
Keep (Back to my own figures, Compare on a link, Keep refused), Keep writing the offer once with Undo, a phone with no
mortgage, the sentences, and invariance over every invented household.

## Two offers side by side (gap list, next 60, item 1; claude-b, 2026-11-14)

Points against a lower rate, a lender credit against a higher one, the costs paid at closing or added to the loan, for two
lenders' quotes at once, against keeping today's loan, over the years the person expects to keep it. `twoOffers()` in
`compute.js`; `compute()` does not call it and reads none of its fields, so a plan without them gets exactly the page it
had (invariance test in `module.test.mjs`; checked against 6ffb433 over every invented household, `build.md`).

### What the person sees
- **First view: unchanged.** Once an offer is compared (or offers are saved), one quiet row under the page's cards,
  **"Compare two offers"** (a part of kind `own`; status "set by you" once saved). Not before: the offer's own four boxes
  are the one way in, so a fresh page never asks the same questions twice (the person critic's P3, 2026-11-15), and offer
  1 then starts from the offer compared. Its title is pinned in `qa/first-view-lib.mjs` `PINNED_TITLES` with its reason:
  two lenders' quotes, a thing a person looks for by name, not our guess overridden, so "Set my own numbers" would be
  untrue. The single offer's closing-costs help lost its unsourced "usually 2 to 5% of the loan" (now "from the lender's
  quote: fees, points, appraisal"): the first view is 56 words, one figure fewer, no part.
- **Offers saved, none compared above** (another device, an older plan): the hero says their answer instead of "Type an
  offer below.": "Your saved offers: over 7 years, offer 1 costs $3,309 less than offer 2; ..." (P2).
- **One tap away**, in this order: one line ("Two lenders' quotes side by side, against keeping your loan."); once an offer
  has a rate, the answer in one sentence (one per case, `twoSentence`), and while no offer's boxes are out, one record per
  offer (the payment and how it compares with now, the cash at closing, a credit above the costs said as not counted,
  when its costs are paid back, the fees and interest over the years kept against keeping the loan, and what is still
  owed then, "Still owed after 7 years: $201,586." or "Paid off within the 20 years.") and one for keeping the loan
  (its interest and what it still owes then; while boxes are out, the sentence alone, changing as they are typed); "How
  long you expect to keep the loan" (chips 5, 7, 10 years, Until paid off, Type my own); one offer's boxes at a time, in
  the words of the offer above: "New term in years" (chips 15, 20, 30 years, Type my own), "Offered rate per year",
  "Points (a fee for a lower rate)" (chips None, 1 point, 2 points, Type my own; "Each point is 1% of the new loan, paid at
  closing for a lower rate: about $2,650 here."), "Other closing costs" (not "Closing costs": points are asked just above
  and must not be counted twice; a labelled example worked from the person's own loan), the costs paid at closing or
  added to the loan (two chips), and the lender credit under the form's line named for it, "Lender credit (optional)"
  (P5); the other offer as one line with Change; **"Save these offers"**, outlined (the page's one filled button is the
  offer's Compare, design log: one filled button; P1); "How these are worked out" in three sentences, with the records.
- **Nothing reaches the plan until "Save these offers".** The chips and boxes act on a working copy (module-level, kept
  across the shell's redraws): a chip redraws the answer at once, a box on its change (never per keystroke), and "Not
  saved yet: tap Save these offers to keep them." shows once something changed. The copy is dropped after the save, and
  when the saved offers change under it (another tab, Undo); a reload starts again from the plan. There is no Cancel: tapping the
  old chip or typing the old figure puts it back, and leaving without saving changes nothing in the plan.
- **Offer 1 starts from the single offer** above (rate, term, closing costs; not saved until the person saves), so offer
  2's boxes are the ones out; Change opens offer 1's. Offer 1 saved alone opens offer 2's boxes after the save.
- **After the save** the part stays open (R17, `pendingTwo.part`), and the green line naming the answer (R7) stands in the
  answer's place at the top of the part, said once: "Saved. Over 7 years, offer 1 costs $3,309 less than offer 2; offer 2
  would cost less if you move or pay it off within 3 years 9 months." The page brings it up under the top bar, so the
  shell's bottom copy is not needed (P6: it was bold above, green under Save and copied at the bottom). The next change
  puts the plain sentence back. A Save with no rate is held at the rate box ("Type the rate, like 5.5."); no box in the
  part is `required` (R9 item 9).
- The single offer's Compare keeps the saved offers (`{ ...refinance, rate, termYears, closingCosts, yearsStaying }`).
- One offer's boxes at a time, and the records only while no boxes out, keep the open part within R15 (1,300 px at 390):
  for the invented family 1,168 px on opening after a compared offer (offer 1 started from it), 1,130 on opening with two
  offers saved, 1,223 after the save with both offers' records (the lines still owed included). At 320: 1,301 and 1,321
  on opening.
- Builder's choices: the years kept are the person's for this comparison, saved with the offers (`keep`), not the single
  offer's `yearsStaying` (which keeps its meaning for the answer above); a tie is within $100; a credit above the fees is
  not counted (and said so); the tax effect of points and interest is left out; the comparison's break-even counts the interest saved (see
  "The same basis as the page").

### Inputs
`debtPlan.refinance.offers?: [offer, offer]`, an offer `{ rate, termYears, points, credit, costs, rollIn }` (each read with
its default: 30 years, 0 points, $0 credit, $0 costs, paid at closing; a rate from 0 to 30% makes it count), and
`debtPlan.refinance.keep?`: whole years (1 to 40) or `"payoff"`; absent, the single offer's `yearsStaying`, else 7. Params
`offers` and `keep` win over the plan's (the page's working copy).

### Formulas
B = today's balance, r0 its rate, P0 its payment for the loan (principal and interest; `toLoan` from the Mortgage page, the
tax and insurance `escrow` E split out and kept on both sides). An offer: rate r, n = 12 x its years, p points, C credit,
K other closing costs.

1. **Points.** Each point is 1% of the new loan. Paid at closing: points = p% x B. Added to the loan, they are on the
   bigger loan: L = B + p% x L + K - C, so **L = (B + K - C) / (1 - p%)** and points = p% x L.
2. **Fees and credit.** Fees = points + K; credit used = min(C, fees) (a credit above the fees is not paid out: in a
   refinance that keeps the loan's size it only pays costs; builder's simplification); net = fees - credit used. The
   part left over, **creditLeft = C - credit used**, is not counted, and the page says so under that offer ("The credit
   is $13,700 more than the costs; that part is not counted."), so a big credit never vanishes silently.
3. **Cash at closing.** Paid: L = B, cash = net. Added: L = B + net (formula 1), cash = $0.
4. **Payment.** P = pmt(r/12, n, L) = **L x i / (1 - (1 + i)^-n)**, i = r/12, to the cent (`core/math/finance.js`, tested in
   `tests/finance.test.mjs`); the whole payment is P + E; the monthly saving is today's whole payment less the new one.
5. **Interest month by month** (`interestRun`, the same loop as `compute()`'s "interest while staying"):
   i_k = b_(k-1) x rate / 12, b_k = max(0, b_(k-1) + i_k - P), stopping when the loan is paid off; I(k) = i_1 + ... + i_k.
6. **Cost over k months.** An offer: **net + I_offer(k)**; keeping today's loan: **I_keep(k)**. Why this is the whole cost:
   the money out over k months is the cash at closing + the payments + what is still owed at month k (paid off when the
   person moves); the payments are interest plus principal, so money out = cash + L + I(k); less today's B, owed either
   way, it is net + I(k). Principal paid is the person's own money and is not a cost. (Test: the identity against an
   `amortization()` schedule.) **Still owed at H** (`owed`, `keeping.owed`) = b_H of the same loop, shown on each
   record ("Still owed after 7 years: $234,224"), so a longer loan's lower payment is read with the bigger balance it
   leaves: for the family, 5.25% over 30 years with no costs owes $234,223.96 after 7 years against $201,999.10 kept
   and $201,586.47 for offer 1, and its cost already counts that (test: owed against the `amortization()` balance, and
   cost = cash + payments + owed - B for both loans).
7. **Break-even** = the first month k (1 to the longest loan) with **I_keep(k) - I_offer(k) >= net**. Written as the brief
   asks, "the running saving in payment (and the higher balance) covers the up-front cost", it is the same month:
   k x (P0 - P) + b_old(k) - b_new(k) >= cash at closing, because each payment is its interest plus its principal (test:
   both ways give months 32 and 21 in the example). `noCosts` when net is $0; `null` (never) when it is not reached.
8. **Which costs less.** diff = cost_1(H) - cost_2(H) over the horizon H; **a tie when |diff| < $100** (builder's line,
   `TIE`). "The other would win": `within` = the last month before H where the other offer costs at least $1 less (it wins
   if the person moves or pays off within it); `from` = the first month after H where it does (it wins if they keep the
   loan that long). When both exist the one nearer H is said (two crossings happen only with very different loans).
9. **Horizon.** H = 12 x the years kept (at most 600 months, as `compute()` caps the stay); "Until paid off": the longest of
   today's loan and the two offers (at most 600 months).
10. **The case.** none (no rate typed), one (one offer has a rate), keep (both cost more than keeping), tie, two.

**Worked example** (the invented family of `qa/fixtures/family-plan.mjs`: $265,000 left at 6.25%, $1,980 a month, no tax
or insurance in it, 230 months to go; kept 7 years, H = 84):
- Offer 1: 5.25%, 20 years, 1 point, $4,000 other costs, paid at closing. Points = 1% x 265,000 = $2,650; net = $6,650 =
  cash at closing. P = 265,000 x 0.004375 / (1 - 1.004375^-240) = $1,785.69, $194.31 less than now. Break-even: month 32
  (2 years 8 months). Cost over 84 months: 6,650 + 86,584.43 interest = $93,234.43.
- Offer 2: 5.625%, 20 years, no points, $1,500 lender credit, $4,000 costs added to the loan. L = (265,000 + 4,000 - 1,500)
  / (1 - 0) = $267,500; net = $2,500; cash $0. P = $1,859.04, $120.96 less than now. Break-even: month 21. Cost over 84
  months: 2,500 + 94,043.06 = $96,543.06.
- Keeping: $103,319.10 of interest over 84 months. Offer 1 is $10,084.67 under it, offer 2 $6,776.04; offer 1 is
  $3,308.63 under offer 2, and offer 2 is the cheaper one through month 45: "Over 7 years, offer 1 costs $3,309 less than
  offer 2; offer 2 would cost less if you move or pay it off within 3 years 9 months." (Test: "the README's worked
  example, figure by figure".)

**The same basis as the page.** For a plain offer (no points, no credit, paid at closing) the saving against keeping is
`compute()`'s `netWhileStaying` to the cent, and the payment is `compute()`'s (test). The single offer's "Costs paid back
in N months" divides the closing costs by the drop in the payment (kept as it is); the comparison's break-even counts the
interest saved, so the lower payment of a longer loan is not counted as a saving (that money is still owed). For the
family, 5.5% over 30 years with $6,000 of costs reads "13 months" above and "4 years 5 months" in the comparison; the part
says why in one sentence. (WORKBOARD 2026-11-11 already noted the single offer's two bases as a wording question for the owner.)

### Sources (read 2026-11-14)
- **Points**: IRS Publication 936 (2025), *Home Mortgage Interest Deduction*, dated Oct 28, 2025,
  https://www.irs.gov/pub/irs-pdf/p936.pdf, "Points": "The term 'points' is used to describe certain charges paid, or
  treated as paid, by a borrower to obtain a home mortgage", and test 8, "The points were figured as a percentage of the
  principal amount of the mortgage". One point = 1% of the loan is the usual convention, as the app's glossary says
  (`modules/ai/glossary/data/terms.js`, "Points"). The same section: points paid to refinance are generally deducted over
  the life of the loan, not in the year paid; **the comparison leaves tax out** (no deduction, no tax on either side).
- **Lender credits, closing costs**: definitions only (the glossary's "Closing costs"). No current figure is used: no
  rate, no cost, no limit. www.consumerfinance.gov and www.freddiemac.com were refused by this session's network
  (2026-11-14, the proxy's 403), so the arithmetic is written out above instead of cited.
- **Closing costs box**: no sourced share of the loan could be read, so the box shows an example worked from the person's
  own loan, labelled as one ("For example, 3% of your loan would be $7,950"). The single offer's old help, "usually 2 to 5%
  of the loan", had no source and now reads "from the lender's quote: fees, points, appraisal".
- No money is discounted or raised for prices: dollars as paid ("not adjusted for prices", said in the part).

## A blank closing-cost box is not $0 (fix round r2, claude-b, 2026-11-15)
An earlier critic found the page saying the offer pays for itself in "0 months" when the closing-cost box was left blank.
Reproduced on the invented family ($265,000 at 6.25%, $1,980 a month; the offer 5.5% over 30 years, kept 7 years): the hero
said "Worth it", the tile "0 months / $0 of closing costs" and the sentence "you come out $6,567 ahead after the closing
costs"; and Compare saved the blank box as `closingCosts: 0`, so a blank could never be told from a typed 0 again.
"Compare two offers" did the same with an offer's "Other closing costs": "nothing to pay at closing", "No costs to pay back."
- **Saved as typed.** Compare writes `closingCosts: null` for a blank box (was 0); "Save these offers" keeps an offer's blank
  `costs: null`. A typed 0 is saved 0 and still means no costs. (A blank saved before this change was written as 0 and reads
  as no costs: it cannot be told apart.)
- **compute.** `blankCost(x)`: absent, null, "" or not a number. With the box blank the sums run with no costs, so every
  figure is kept (the payment, the saving, the interest both ways, the whole loan); `costsMissing: true`; `breakEvenMonths:
  null`; `verdict: null`, except "not worth it" when even no costs would not pay for it (any cost makes it worse).
  `netWhileStaying` is then S = interest now - interest on the offer over the years you stay, the most the closing costs can
  be for the offer to pay for itself (net = S - costs > 0 exactly when costs < S). Family: S = $103,319.10 - $96,751.95 =
  $6,567.15. No figure from outside the plan: the costs are the person's own quote.
- **Words, one per case** (`headline`, `stayWords`, `paidBack` in view.js, each with a test):
  - headline: "Pays for itself if the closing costs are under $6,567" (blank); "Not worth it" (blank, and worse even with
    no costs: 6.5% over a new 30 years costs the family $11,982 more interest over 7 years); typed: "Worth it", "A close
    call", "Not worth it" as before.
  - the years you stay: "Over the 7 years you plan to stay you pay $6,567 less interest, so it pays for itself if the
    closing costs come to less than that." / "... you pay $11,982 more interest, even before any closing costs." / "...
    you pay about the same interest, so any closing costs make it not worth it." (within 50 cents); typed: "you come out
    $567 ahead after the closing costs" ($6,000 typed) or "$433 behind once the closing costs are counted" ($7,000), as before.
  - the tile "Costs paid back in": "Not known yet" / "Type the closing costs under “The figures” to see when they are
    paid back." (blank, the payment lower; the part's name in quotes, so its capital reads as a name); "never" / "the payment does not go down" (blank or typed); typed: "13 months" /
    "$6,000 of closing costs" ($6,000 / $475.36 a month = 12.6, rounded up), "0 months" / "$0 of closing costs" for a typed 0.
  - an offer of "Compare two offers": "Its other closing costs are not typed yet and count as nothing here: type them to see
    when they are paid back." in place of the break-even line; the cash line "$2,650 for the points at closing; other costs
    not typed yet" (1 point on $265,000), "nothing at closing: $2,677 added to the loan" (the point added), or "other closing
    costs not typed yet"; a lender credit is not said to be more than costs nobody typed; the offer's line in the form says
    "5.5%, 30 years, no points, other closing costs not typed yet" (not "costs paid at closing").
  - the comparison's sentence (`missingSentence`, fix round r2's second pass: two critics found it read exactly as with the
    costs typed as 0, "offer 1 costs $14,201 less than offer 2, and it stays the cheaper one however long you keep the loan").
    The sums stay the ones with no other costs; costs not typed can only make that offer dearer (paid at closing, added to the
    loan, or taken out of a credit: `offerCosts` never lowers an offer's net when its costs rise), so the sentence claims only
    what they cannot undo, one case each: one offer, "Over 7 years, offer 1 costs $6,567 less than keeping your loan, not
    counting its other closing costs: they are not typed yet." / "... $21,131 more than keeping your loan, even before its
    other closing costs." / "... about the same as keeping your loan before its other closing costs, so any such costs make it
    cost more."; keeping wins: "... offer 1 costs $21,318 more, offer 2 $20,579 more, even before offer 1's other closing
    costs."; a tie: "the two offers cost about the same, $50 apart, not counting offer 1's other closing costs: type them to
    see which costs less."; the cheaper offer blank: "offer 1 costs $14,201 less than offer 2, not counting offer 1's other
    closing costs: type them to see which costs less." (no winner claimed); only the dearer one blank: "offer 1 costs at least
    $12,111 less than offer 2: offer 2's other closing costs are not typed yet." In the last two, when the other offer would
    win (sooner or later) is not said: the costs not typed move it. The hero's line for saved offers is this sentence too.
- **Where the box is.** After a reload the four boxes are folded under "The figures" (R8), so the tile names it. The part is
  not opened for the blank box: closing costs are not required, and the page answers without them. The box's help line ends
  "Leave blank if you do not know yet." (a person critic's P5), so leaving it is not taken for a mistake.
- **Invariance** (`module.test.mjs` "r2 invariance"): a typed cost (0 included) gives the figures of the formulas above, key
  for key, for every invented household with a mortgage and three rates; a blank gives exactly the output with 0 except
  `breakEvenMonths`, `verdict` and `costsMissing`. Run against ab3bdde's own code over the same households: the build log.
  The one change on purpose: a plan whose box is blank (absent or `null`, as a plan saved before the field, or Compare's
  blank from now on) no longer reads as $0: before, `{ rate: 0.05, termYears: 30, yearsStaying: 7 }` on the debt fixture gave
  `closingCosts: 0`, "worth it" and a break-even of 0 months; now `verdict: null`, `breakEvenMonths: null`, `costsMissing:
  true` and every other figure as before. No other module reads these keys (grep, 2026-11-15: only this page and its tests
  import this compute). A plan the old Compare saved with a blank as 0 still reads as a typed 0.
- The guesses ledger's row for this box (`overview/guesses/coverage.js`) now says how a blank is handled ("compute:", the page
  says the costs are not typed and gives the most they can be); it said "fallback:0" before. The coverage count is unchanged.

## Share these figures (gap list, next 60, item 33; claude-b, 2026-11-16)
One quiet tap away, at the foot of "The figures" (the part that holds the offer once it is compared, so never on the
first view): "Only these figures go in the link; nothing is sent until you send it." and an outlined "Share these
figures", which hands the link to the phone's share menu (or copies it, or shows it to copy by hand) and says what goes
(fix round 2026-11-16, critics P1 to P4): "Link copied: paste it into a message. It carries the offered rate, the new
term and 2 more figures, nothing else. The other phone compares the offer with its own mortgage." (the spec's `note`),
with "It opens only on this device." or "... on phones on your home network." where the address is not a public one.
The helper is
`core/share-link.js` (`tests/share-link.test.mjs`); this page's list is `SHARE_SPEC` in `view.js`.

What the link holds: the offer only, `#/debt/refinance?share=rate:5.25,term:20,costs:4500,stay:7` (`rate` 0 to 30% as
its box allows, `term` 1 to 40 whole years, `costs` the closing costs, $0 to $10 million, a typed $0 kept as $0, `stay`
the years you expect to stay, 1 to 40). Never the mortgage it is compared with (balance, rate, payment, lender), never
"Compare two offers" (`offers` and `keep` stay on the phone they were typed on), never anything else from the plan.

Opening a link: the offer is compared with **this phone's own mortgage**, from a copy of the plan with the link's offer
in `debtPlan.refinance` (a box the link leaves out keeps this phone's own figure), under "Figures from a shared link:
nothing in your plan has changed.", "The link filled in 4 figures on this page." (fewer: then "The rest are your own
figures." or "Anything it left out starts as on a new offer.", the spec's own `rest` words: a blank costs box here is
"not known yet", not a guess) and the outlined "Keep these" and "Back to my own figures"; "The figures" is open while
it shows (critic P5). For the invented family ($265,000 at
6.25%, $1,980 a month) the example offer reads "Worth it": $1,786 a month, $194 less than now; for the debt fixture's
household ($1,724 a month) the same link is $62 more than now. While it shows, "Compare two offers" is not drawn (its
Save would write the plan), and "Compare" compares for this visit only (the offer goes into the address): "Compared:
$1,786 a month, $194 less than now. Nothing in your plan has changed." "Keep these" asks first ("Keep these 4 figures in your plan? They take the place of yours on this page. Undo puts yours
back."; a link with the rate only: "Keep the offered rate in your plan? ...; your other figures stay as they are. ..."),
writes the keys the link holds in `debtPlan.refinance` once (this phone's own costs and years stay when the link leaves
them out, critic F1; the saved two offers stay as they were) and says "Kept. The
offer: $1,786 a month, $194 less than now." with Undo. With no mortgage on this phone the page asks for it as always,
and "Keep these" keeps the offer for later: "Kept. Add your mortgage to see what the offer does." No formula is new:
the answer is this page's `compute()`. Builder's choices as on House down payment (its README, "Share these figures"),
and: the two-offer comparison does not travel (one offer is what a partner sends; the part's working copy would
otherwise need its own visit-only save).

## Ideas / not yet
- Cash-out refinance (on Renovation already). The tax effect of points (Pub. 936: deducted over the loan's life) and of the
  interest; an adjustable rate; private mortgage insurance on the new loan; a third offer.

## Simple first: the opt spec's C13 for this page (R8; claude-b, 2026-11-14)
A what-if page asks first, then answers (docs/OPTIONAL.md R8; the opt spec's table: "before an answer, the offer form (4
boxes); after: ... 'The figures' (the offer) once answered"). The gap spec asks a design on a page whose opt commit has not
landed to do that page's conversion (section 3, rule 1); it is a commit of its own, after the two offers, so it can be
taken or left alone.
- **Nothing compared yet** (every invented household of the first-view check): unchanged, the hero "Refinance", "Type an
  offer below." and the card "The offer" with its four boxes and the filled Compare (no parts card: "Compare two offers"
  comes once an offer is compared).
- **An offer compared**: the hero's verdict and today's loan (the lede loses "The offer you compared is under the boxes
  below."), the card "What this offer does" (sentence, four tiles, the note), then one parts card: **"The figures"** (kind
  `figures`, its status the offer, "5.5%, 30 years"; `holds` the four box names, so `?show=rate` lands on it) and "Compare
  two offers". For the invented family with an offer compared: 192 words, 17 figures and 4 boxes before, 149 words, 16
  figures and 0 boxes after (counted as the module test reads a first view; the check's households have no offer, so
  `tests/first-view.known.json` is unchanged).
- **Compare inside "The figures"**: the part stays open (R17), the page brings the answer card up under the top bar with
  its green "Compared: $1,423 a month, $557 less than now." (D5 kept), and "Tap Compare to see the one typed below." says
  where the boxes are while the figures are stale. The first view of an answered page has no filled button: its one
  filled button, Compare, is the form's Save inside "The figures" (R8 folds the inputs, R18 allows a part's own Save).
- Tests: "R8: once an offer is compared the answer leads ..." and the S11 test (Compare opens only "The figures", Save
  these offers only "Compare two offers"). With both parts open the screen still has one filled button, Compare: Save
  these offers is outlined.

## Touch and input stress test (2026-11-11, claude-g)
- The answer is one card right under Compare (D5): the verdict sentence, a green "Compared: $859 a month, $641 less than now." for
  each compare, then the four figures. The hero keeps the verdict word and today's loan. Typing a new offer marks the figures as
  the last offer compared until Compare is tapped again.
- "Add the mortgage" opens Net worth's add form set to Mortgage, with "Back to Refinance" after the save (DP-3).
- Follow-ups (2026-11-11): after Compare the answer card is brought up under the top bar; "Add its rate and payment" opens the
  mortgage's own form (`mortgageId` from compute) with a way back; "ends 13 years 10 months sooner", not "13.8 years".

## Both sides in one sentence (d2 item 4, 2026-11-29, claude-b)
Once an offer is compared, the hero says the month and the whole loan together under the verdict (`bothSides` in view.js, from
compute's own `monthlySaving`, `offer.totalInterest`, `current.totalInterest` and the two loans' months): "$475 less a month, but
$86,476 more interest and 10 years 10 months longer." (the invented family, 5.5% over 30 years), drawn amber when the whole
loan costs more, plain when it costs less ("... and $14,195 less interest over the whole loan."). The green line after Compare
names what was compared ("Compared: 5.5% over 30 years."), so the result is said once, in the sentence under it.

### After the critics (d2 fix, 2026-11-29)
When the whole loan costs more, the both-sides sentence is the headline, the verdict ("Pays for itself if ...", "A close call")
is the line under it, and the same sentence is the first line of "What this offer does", amber, where the page lands after Compare.

## No mortgage on file (d2 item 7, 2026-11-29, claude-b)
`homeLoanEmpty` (modules/debt/mortgage/view.js, shared with Refinance): someone who rents (no mortgage or home on file and a rent
among the bills: `renting(plan)`) reads "This page is for a home loan. You rent, so there is nothing to work out here yet." with one
outlined way to "Saving to buy a home ›" (goals/house), and no filled button; anyone else gets one filled "Add your mortgage" that
opens the short debt form on Debts set to Mortgage and comes back here (`#/balance/liabilities?add=mortgage&back=debt/...`).

## More on this (d2 item 11, 2026-11-29, claude-b)
The page ends with the "More on this" card its sister pages have (links() from core/ui/more.js; one shut row on a step of the path):
"What would paying the mortgage faster save?" (Mortgage) and "How would a lender see my debts?" (What lenders see).

## Like with like first (ux x5, 2026-12-07, claude-b; tests `tests/ux-x5-home-loan.test.mjs`)
Review findings p4-refi-default-term, p4-refi-figures-ghost. The box "New term in years" used to start at 30, so the invented
family's first compare stretched a loan with 19 years 2 months left by eleven years and read "$475 less a month, but $86,476
more interest and 10 years 10 months longer." It now starts at the years left:
- `sameEndYears(months)` (compute.js, pure, new export): `min(40, max(1, round(months / 12)))` for finite months > 0, else 30.
  19 years 2 months left, 230 months: round(19.17) = 19. compute() itself is unchanged (a blank term is still 30 there), and a
  save keeps `termYears ?? 30`; only the form's first value moved. A shared link with a term starts from the link's term.
- the box's help: "your loan has 19 years 2 months left; 19 years keeps about the same end date, 30 years lowers the payment but
  usually costs more interest" (so the 19-year figure is never read as the only choice); the hero's muted line: "Your mortgage:
  $265,000 at 6.25%, $1,980 a month, 19 years 2 months left." (both only when the months left are known).
- the family at 5.5% as drawn (19 years): "$104 less a month and $27,491 less interest over the whole loan."; the green
  "Compared: 5.5% over 19 years." line and bothSides() stay (design log 2026-11-26).
- the tile "Costs paid back in" with the costs blank: "Type the closing costs in “The figures” below to see when they are
  paid back." ("under" read as a heading above; the part is drawn below the answer).
