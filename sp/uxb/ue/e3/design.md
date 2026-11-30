# e3 design: What you own and your home (claude-b, batch ue)

Worktree: e3/wt, from 521adb8. Base copy (read only) on port 9799; my test servers 9790-9798.
Proof that nothing moved: no compute.js in the diff unless an item names it; where a view-level helper is new it is pure and
tested; first-view counts before (../fv-before.txt) and after with qa/first-view-node.mjs; the WIDE list at the end.

## 1 + 2 + 10. Net worth (p3-nw-edit-jump, p3-nw-first-view, p3-nw-delete-no-undo)
Now: four equal tiles, no sentence, no filled button on the first screen; each row 111 px with Edit + red Delete on its
own line, the amount on line 2, "as of 11/11/2026" on all 10 rows; owned and owed in one list; Edit opens the form at the
foot of the list a screen away; Delete is a browser pop-up and has no Undo; saved totals' Remove is a pop-up too.
After:
- Hero (card accent hero): the big figure via ui.stat "Net worth" with its change line and spark (as now), then one
  sentence "You own $572,700 and owe $285,600." The "Invested for later" and "cash or easy to sell" tiles go into one
  part "2 more numbers" (kind more), so the first view is the answer, one sentence, the list.
- The list, in one card "Your accounts": two groups "What you own" / "What you owe" (h3, as Update my balances), each row
  one tap: name and amount on the first line, "type · bank" under it, a chevron; "as of" only on a row whose date differs
  from the list's usual date, the usual date said once under the heading ("Balances as of 11/11/2026"). Our guess rows
  keep "Our guess for now. Tap to type the real one."
- Tap a row: its form opens under the row (ui.openUnder), heading = the account's name, first box focused from the
  keyboard; Save / Cancel put the row back. At the form's foot an outlined-danger "Remove House" (as Expenses).
- Remove: no pop-up; the account goes at once; a green line where the row stood: "House removed." with Undo
  (ui.undoable + ui.notice undo), "House is back." after. Saved totals' Remove: the same (no pop-up, Undo).
- The one filled button: "Update all balances at once" becomes the filled button under the list's heading? No: the
  page's primary act stays "Save today's totals" (the check-in and the guide name it). "Update all balances at once"
  stays outlined. Decided: keep, the filled button stays in Over time; the hero gets no second filled button.
- Desktop table keeps Edit (opens under the row too) and a Remove inside the form; no Delete column.
- Foot: links() "More on this": "What do I owe, and at what rate?" (Debts), "How long would my cash last?" (Cash on hand),
  "What will I be worth in ten years?" (balance/projection), "Everything on one page" (balance/statement).
Tests that pin today: modules/balance/net-worth/module.test.mjs (Edit/Delete buttons, confirm, "removed."), qa
  first-view kinds, tests/place.test.mjs, tests/taps.test.mjs, tests/ways-back.test.mjs. Grep before changing.

## 3. What you own (p3-assets-kind-default, p3-assets-form-long)
Now: Kind starts on "Electronics and computers"; 11 boxes.
After: Kind starts on "Choose one" (required; the form says "Pick what kind of thing it is." at the box) unless a kind is
guessed from the name (sofa, couch, table, bed, chair -> Furniture; laptop, phone, tv -> Electronics; ring, necklace,
watch -> Jewelry ...), filled on leaving the name box while Kind is still "Choose one". First view: What it is, Kind,
What you paid, Day you bought it; the other seven `more: true` (the kit's "More details (optional)"). "Worth a look":
at most 3 rows, belongings' lines grouped ("3 belongings have no policy picked"). Remove: at once, with Undo (item 10).
The hand-written "How worth now is worked out" <details> becomes part(kind how).

## 4. Months disagree (p3-months-disagree)
Decision: no default change of what counts (it would move the cushion on ten pages that read balance/liquidity); the two
pages say the SAME figure from the same function: Net worth's "cash" line reads ctx.computeOf("balance/liquidity")
(runwayMonths) and says "Cash you can use covers 0.9 months of bills ›" (link to Cash on hand) inside "2 more numbers";
Cash on hand lists a set-aside account under its own line "Set aside for goals (not counted)". Statement (claude-a):
for the lead, it should call balance/liquidity compute's runwayMonths and its words.

## 5. Cash on hand first view (p3-liq-first-view)
After: hero = "0.9 months covered" + bar + ONE sentence ("Your usable cash covers 0.9 months of the bills you have to
pay; the plan aims for 6: $24,410 more gets you there."), the months chips (3 / 6 / 12 / Type my own: choice() writing
assumptions emergencyMonths, the same field Assumptions writes, with Undo); "enough for now" uses the neutral pill;
tiles cut to the new ones (Usable today, Investments you could sell); the three lists become one part "Where the money
is" (kind item). The move card's paragraph shortens.

## 6. Buying a home / big purchase and Renovation empty (p3-purchase-empty-wrong)
After: with no income/spending (leftover unknown) the fit lines and "Left over each month" tile are not drawn; one gray
line "Add your income and spending to see whether it fits." with "Set up my plan ›"; with no accounts the cash line says
"Add your accounts to see whether you could pay cash." A fit line is green only when the left-over is known and covers
the payment. Renovation with no home: "Add your home first" and its one button.

## 7. Your home (p3-home-year-cost-silent, p3-home-ahead-unlabelled)
After: in "A year of owning it", a row for property tax and home insurance while either is empty: "Not counted yet:
property tax, home insurance. Add them ›" (opens the details part at that box via ?show=). "Ahead" rows: "In 5 years
(2031) · yours: about $228,000" / "worth about $451,000, $223,000 still owed" (rounded as the design log 2026-11-26
retirement rule: nearest $100 under $100,000, $1,000 above). Details form: keep What you paid, Year you bought it,
Property tax, Home insurance; the other six `more: true`. Saved line names the year cost.

## 8. Home goal for an owner (j2-F28)
After: when the plan has a home (property account) and a mortgage, the page leads with the move: "Moving house: selling
yours would leave about $92,200 (worth $380,000, owe $265,000, about 6% to sell)." and counts it with the saved money
in the cash to put down, in a view-level helper (pure) that adds the home's net to the "set aside" side only for the
sentence and the "When you get there" line? No figure of compute changes: the sentence is new words with a figure
worked from the plan (worth - owed - 6%), the same rule Your home uses for "You would keep". Tiles split per home.
For the lead: Get started's home question should ask "Do you own a home now? Will you sell it to buy the next one?".

## 9. Life insurance first view (j2-F29)
After: hero = heading + one row per person "If Ana died: about $312,000 short" / "If Bo died: nothing more needed",
one line "Term life insurance until about 2042 (when Cy is 22) is the usual way to cover it." Each person's card folds
"How it is worked out", "Social Security for the family", "For how long" as parts. No figure changes. The chips
(writing a policy) are not built: they write data and the item says first view only.

## 11. Words
- p3-realestate-word: "as Real estate" -> "(type: A home or land)" on Your home and Renovation; Accounts and Update use
  typeName() from net-worth/compute.js (one list).
- p3-proj-precision on Your home and Rent or buy: the design log's rounding rule for projected figures.
- p3-todays-dollars-two-meanings: Renovation "counting what your cash would have earned"; Home and Rent or buy "in the
  dollars of that year".
