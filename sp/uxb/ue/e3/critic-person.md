# e3 critic, the person on a phone: What you own, and your home

Worktree `$SP/uxb/ue/e3/wt` (13 commits on 6a1ff21) against the base copy `$SP/uxb/ue/base`.
Both served side by side (ports 9790 old, 9791 new; both stopped), phone emulation with touch, sandbox only.
Households: empty (new phone), family (owners), renterDebt, Ruth, Sam, Jordan, Pat and Lee, the retired couple, plus two
mutated families (a "House down payment" goal of $60,000; two people short of life insurance).
Sizes: 390 x 844 and 320 x 568, light and dark, Largest text (`?look=largest`), amounts hidden (`?look=hide`).
Scripts, logs and every screenshot: `$SP/uxb/ue/e3/crit-person/` (`run.mjs`, `s*.json`, `s*.out.json`, `shots/`).
I did not read build.md. Nothing in the worktree was edited (`git status` clean).

Checks I ran in the worktree: the 14 changed modules' tests + `tests/ue-e3-own.test.mjs` + `tests/ue-e3-home.test.mjs`: 407 pass, 0 fail.
`tests/first-view/*.test.mjs`, `more`, `modules`, `static-host`, `wording*`: 435 pass, 0 fail (12 "todo" rows, all claude-a's lane).
`npm run -s check`: OK. `node tools/leak-guard.mjs --worktree`: OK.

## Verdict

Most of it is plainly better and I would keep it: Net worth's first view, editing under the row, What you own's form,
the months chips, the two-line life insurance answer, Your home's year and the figures ahead, the empty Big purchase
page, Remove with Undo. No page scrolls sideways at 390 or 320, light or dark, Largest or hidden.

It is not ready to land as it is. Two things are worse or unmet:
- **e3-P1**: on the new Net worth, typing in an open row is thrown away by a tap on any other row, with a message that
  is not true. The old page kept it and said so. Every row is now a full-width tap target, so this slip is easy.
- **e3-P2**: item 8 (j2-F28) is not met for the very household that reported it: an owner with a "House down payment"
  goal still reads "$60,000 buys a home of about $246,000" first, and the page now gives two answers that disagree.

One thing needs the lead's decision before landing (**e3-P3**): the build does exactly what the owner declined on
2026-09-15 (tap the row to edit, Delete inside the form) and does not say so.

## Item by item (old against new, read side by side)

| # | item | new against old | why, as a layperson |
|---|---|---|---|
| 1 | p3-nw-edit-jump | **plainly better**, with one regression (P1) | Tap "House": the form opens right under the row, the page moves 0 px (old: jumped 1,168 px to the foot, focus left off screen). Save says "House saved." where the row is. Reload and Back keep the open form and the typed figure. `shots/nwedit-new-a-edit.png` against `shots/nwedit-old-a-edit.png` |
| 2 | p3-nw-first-view | **plainly better** | One figure, one sentence ("You own $572,700 and owe $285,600."), "2 more numbers", then rows with the amount on the name's line, owned and owed apart, the date once. 10 red Delete buttons gone. `shots/nw-family-new.png` against `shots/nw-family-old.png`; holds at 320 px Largest (`shots/v320L-balance_net-worth-family-new.png`) |
| 3 | p3-assets-kind-default, -form-long | **plainly better** | "Sofa" picks Furniture by itself (worth $975, old: $150 as "Electronics"); "Thing" with no kind is stopped at the box with "Pick what kind of thing it is."; four boxes and "More details (optional)" (old: eleven boxes, "Add it" at y=1810, now 1191). `shots/as-nokind-new-a-nokind.png` |
| 4 | p3-months-disagree | **better** on the two pages | Net worth's "Cash you can use today $4,200, covers 0.9 months of the bills you have to pay; $11,500 more is set aside for goals" is Emergency fund's own figure and words; the list under "Where the money is" now adds up to the tile. The page still opens red "thin, 0.9 months" for a family whose $11,500 sits in an account kept for a goal called "Emergency fund" (the blue box still has to be found and tapped) |
| 5 | p3-liq-first-view | **better**, one thing slightly worse (P6) | Target said once; chips 3 / 6 / 12 / Type my own change it in place with "Aiming for 3 months now. Undo"; "enough for now" is a plain pill over a gray bar (verified: old `pill warn` + amber bar). The filled button is lower than before |
| 6 | p3-purchase-empty-wrong | **better on a new phone, unchanged for some households** (P4, P5) | Empty plan: no "$0 Left over", no green "Fits ... $0 still spare", one gray line. A renter short each month now reads "Needs $153 a month more than you have left." (old: "Fits in the money left each month: $0 still spare."). But Jordan (a home, no bank account) still reads both wrong sentences |
| 7 | p3-home-year-cost-silent, -ahead-unlabelled | **plainly better** | "Not counted yet: property tax and home insurance. Add them ›" opens the details; Save says "Saved. A year of owning it is now $29,353."; each row ahead says "$228,000 / yours, of a home worth about $451,000; $223,000 still owed". Details open on four boxes |
| 8 | j2-F28 | **not met** (P2) | A new card says what selling leaves, but the headline and every figure still answer a first-time buyer |
| 9 | j2-F29 | **plainly better** | "If Ana died: about $287,000 short." / "If Bo died: about $306,000 short.", the usual cover once, "Why these amounts" one tap away; the filled button moved up from y=421 to 316. One person short is unchanged. `shots/life2-new.png` against `shots/life2-old.png` |
| 10 | p3-nw-delete-no-undo | **plainly better**, small flaws (P8, P9) | No pop-up on Net worth (account, saved total), What you own, Account detail, Rental; a green line where the row stood with Undo; Undo puts it back ("Visa card is back."). Old: a browser dialog, no Undo, the line at the top of the page |
| 11 | words | **better**, one sum now off (P7) | One set of type names on Account detail and Update my balances; "(type: A home or land)"; figures years out rounded; "counting what cash earns" on A home project |

## Findings

### e3-P1 (sev 4) Net worth: typing in an open row is lost by a tap on another row, and the note about it is wrong
Steps (family, 390 px, new app): Net worth, tap "Chase checking", type 5100 in Current balance (do not save), tap the
"Ally savings" row.
New: Chase checking's form shuts, Ally savings' opens, and a note at the bottom says **"Some of what you typed in
"What you own" was not put back: those figures were changed since."** Nothing was changed. Tap Chase checking again:
the box holds 4,200; the 5,100 is gone (plan still 4,200). `shots/nwswitch-new-a-switched.png`, `s15.out.json`.
Old, same steps with Edit: **"Not saved yet: what you typed in "Edit Chase checking". Open it / Undo my typing"**, and
opening Chase checking again shows 5,100.
Same cause, second symptom: leave Net worth with the figure typed and the warning on the next page reads "Current
balance: your change to $5,100 on Net worth was not saved." (old: "Chase checking: your change to $5,100 was not
saved."). The account's name is gone (`s3.out.json`).
Why it matters: every row is now a full-width tap target directly above and below the open form; a thumb that scrolls
the form touches one. The old page had only the small Edit buttons.
Fix: give each row's form its own name for `core/place.js` (the account's name or id, as the old heading "Edit Chase
checking" did), so typing is kept per account and both notes name it; then the old words come back by themselves.

### e3-P2 (sev 4) Home goal for an owner who moves (j2-F28): the first-time buyer's answer is still the answer
Steps: family plus a goal "House down payment" $60,000 by 2031, $500 a month (the household j2 walked), `goals/house`.
New first screen (`shots/house-goal-new.png`): title "Your next home", then the old sentence unchanged: **"Your
"House down payment" goal of $60,000 buys a home of about $246,000"** (they own a $380,000 home). The "Moving house"
card says "Selling your house would leave about $92,200 ...: **enough for the cash this home needs at closing.**"
and under it "The figures below count only your savings, not the sale." Further down: "With $0 set aside ... and $500
a month, **you have it in about 9.2 years (January 2036)**." One page, two answers: enough today, and nine years.
The tiles still pair two homes in one row ("$574,250 Up to about" beside "$1,710 This home a month"), j2's second
point. The brief asked that the page *count* what the present home would leave; it only mentions it.
For an owner without a house goal the filled "Work it out" left the first screen (y=792 old, 1,003 new,
`shots/fv-goals_house-family-new.png`).
Fix: when the plan holds a home, count the sale in the answer (cash at hand = what the sale leaves + set aside;
"buys up to about $X" from that, capped by what the pay supports), drop the "goal of $60,000 buys ..." sentence for
owners, say "When you get there" from the same cash, one card per home, and keep the price box and its button on
the first screen. If the figures must wait for Get started's question, the card should not say "enough".

### e3-P3 (sev 3, for the lead) The owner's recorded choice on Net worth rows is reversed without saying so
docs/DESIGN_LOG.md, "2026-09-15 Pass 2, round 4: Net worth with data", finding 1: options "A) tap the row to edit,
Delete inside the form / B) keep both buttons ... / C) Leave as is"; **Owner chose: B**. The build is option A.
docs/OPTIONAL.md R9 row 10 still lists "Edit and Delete on Net worth rows" as never folded, and the builder's draft
log entry (`e3/design-log.md`) does not mention it. As a person on a phone I find A better (rows half as tall, no ten
red buttons), and the owner's 2026-11-26 words may cover it, but AGENTS.md says a logged choice is not undone.
Fix: the lead decides. If A stays: the log entry says it replaces the 2026-09-15 choice and why, and OPTIONAL.md row
10 drops the item. If not: keep the row as one tap and put a small "Remove" back on it.

### e3-P4 (sev 3) Big purchase and A home project: the wrong cash sentences survive when the plan has accounts but no bank account; and A home project still gives a verdict on a new phone
- Jordan (a home and a mortgage, no bank balance), `property/purchase`, new = old: "Pay cash now $3,000. **There is
  not this much usable cash: the rest is set aside for goals or is your emergency fund.**" (no goals, no fund).
  `property/renovation`: "**Usable cash is $0: not enough to pay cash, and it is meant for emergencies (target
  $22,800).**" Ruth with only her retirement account reads the same sentence on Big purchase (`s11.out.json`,
  `s13.out.json`). The gate is "any account you own"; it should be "any cash account".
- Empty plan, `property/renovation` (`shots/fv-property_renovation-empty-new.txt`): the second tile still says
  **"Personal loan / Cheapest way to pay"**. That verdict rests on the same $0 of cash the page now admits it does
  not know ("Add your accounts to see whether you could pay cash.").
Fix: gate on cash accounts; while cash is unknown, do not name a cheapest way (show the ways, say "Add your accounts
to see the cheapest for you").

### e3-P5 (sev 3) "Add them ›", the one first step, is a 16 to 20 px tall text link
Measured by the kit's census: 68 x 16 px at 390 on Big purchase (empty) and Your home (family), 79 x 19 on A home
project; 89 x 20 at 320 Largest (`s4a.out.json`, `s10.out.json`). The same pages in the old app had no small target,
and the app's other "... ›" links are 44 px rows. On Big purchase it is small gray text at the foot of the card
(`shots/fv-property_purchase-empty-new.png`), easy to miss and hard to hit.
Fix: draw it as the app's link row (44 px), on its own line.

### e3-P6 (sev 2) Emergency fund: the filled button moved further down
Family, 390 px: "Save the new balance" at y=903 in the old app (the finding's own complaint: under the fold), y=949
in the new. The chips took the room. Renter: 759 to 804, so its lower edge is now cut by the fold (804 + 44 > 844).
Fix: put the chips on one line with "Type my own" (or fold "Choose which bills you have to pay ›" into the same
line), or move the balance box above the blue box.

### e3-P7 (sev 2) Rent or buy: the rounded figures no longer add up
Family: headline "**$104,000** Example: renting ahead by", under it "buyer **$187,000**, renter **$292,000**"
(292,000 less 187,000 is 105,000). Old: $104,290 with $187,220 and $291,520, which agreed.
`shots/fv-property_rent-vs-buy-family-new.txt`.
Fix: round the two parts, then show their difference.

### e3-P8 (sev 2) The green line with Undo comes back in the wrong place after leaving the page
- Net worth: remove Visa card (line where the row stood), go to another page, Back: the line is now the first thing
  on the page, 1,100 px above where the screen reopens (`replay.mjs` output: "@64" then "@-1039").
- Account detail: remove a day's balance, go away, Back: the line is at the top again and the bottom note replays
  "Removed the balance for 11/30/2026. Undo" as if it had just happened (`shots/acct2-new-back.png`).
What you own keeps it in place. Fix: one behaviour on all four pages: keep it where the row stood, no second note.

### e3-P9 (sev 2) Account detail: Undo ignores a tap for about a second
Remove a saved day's balance: the page moves so that Undo lands under the thumb that just tapped Remove. A tap on
Undo 0, 300 or 700 ms after it appears does nothing, with no sign (no click reaches the page: the shell's tap guard,
core/taps.js, "changed"); at 1,500 ms it works (`acct4.mjs`). On Net worth and What you own an Undo tapped about a
second after the removal worked; I did not time those two more finely.
Fix: do not move the page so that Undo sits on the spot just tapped, or mark the Undo of a just-drawn line
`data-taps="repeat"`.

### e3-P10 (sev 2) Net worth: after a save the green line does not say the new answer
House $380,000 to $395,000: the line reads "House saved." Net worth went from $287,100 to $302,100 one screen above
(`s3.out.json`). docs/OPTIONAL.md R7 asks for the answer in the line; Your home now does it.
Fix: "House saved. Your net worth is now $302,100."

### e3-P11 (sev 2) Your home: removing a job still asks through the browser's pop-up
"Work done on the home", add "New water heater", Remove: a dialog "Remove "New water heater" from the list?", then a
green line with Undo as well (`s14.out.json`). The track's own rule is that nothing typed is removed through a
pop-up; this is on a page the track redrew.
Fix: drop the pop-up; the Undo is already there.

### e3-P12 (sev 2, for the lead) The draft design-log rule names a word the wording check refuses
`e3/design-log.md` ends two entries with: "today's money" means only prices taken out. `tests/wording.test.mjs` line
45 turns "today's money" into "today's dollars" (and lists Projection's "today's money" as slips to fix); Net worth
itself says "Both are in today's dollars." On screen the builder did the right thing (the phrase is gone from A home
project, Your home and Rent or buy). Only the rule sentence is wrong.
Fix: the rule reads: "today's dollars" means only prices taken out.

### e3-P13 (sev 1) Small things that look unfinished
- Net worth: the open row's "›" does not turn, and tapping the open row again does nothing (only Cancel shuts it).
- Net worth: the line picture fills about 60% of the now full-width tile; "today" hangs in the middle
  (`shots/nw-family-new.png`).
- Account detail's picker: "Bo's Roth IRA (Roth (tax-free later))", brackets inside brackets. Better: "Bo's Roth IRA
  · Roth (tax-free later)".
- Big purchase on a new phone: one lone "Price" tile in a card of its own.
- Your home's "More on this" is still two bare buttons ("Mortgage", "A home project") while Net worth's new one is
  rows of questions.
- `modules/balance/accounts/view.js:112` still writes `<details>` by hand ("Balances by day") in a view this track
  touched.
- "In the dollars of that year, rounded." is correct but stiff. Plainer: "Not adjusted for rising prices. Rounded."

## The changed screens, judged whole

- **First view simple?** Yes on Net worth, Emergency fund, Life insurance needs, What you own, Your home. The home
  goal got one card longer for owners.
- **Does the eye land on the one thing?** Yes: the net worth figure, "0.9 months covered", the two "If ... died" lines.
- **Words.** Plain on the whole. I object to: "Your "House down payment" goal of $60,000 buys a home of about
  $246,000" for an owner (P2); "Some of what you typed in "What you own" was not put back" (P1); "The figures below
  count only your savings, not the sale." (an answer that says it is not the answer).
- **Next step obvious, way back?** Yes. "Add them ›" puts a "‹" in the top bar on Your home. Net worth now ends in
  four questions and "Next: Update my balances ›".
- **Does every save confirm itself where the eye is?** Net worth: yes, in place. Your home and Account detail: in the
  bottom note (the line itself is at the top of the page, as before).
- **Sideways scroll?** None, at 390 and 320, light and dark, Largest, hidden (40 page loads, `s10.out.json`).
- **Taps 44 px?** All but "Add them ›" (P5).
- **One filled button?** Per screen, yes. With a row open Net worth shows "Save changes" filled and "Remove House"
  outlined in red; "Save today's totals" is a screen below.
- **Back and reload?** Net worth keeps the open row, the typed figure and the place over both (`s3.out.json`).

## Seen in passing, not this track's
- Home goal, Jordan: "At 1614 a month this home is over what the lenders' rules suggest" (no $ sign, no comma;
  compute.js is unchanged by this track).
- Account detail: removing a saved day's balance leaves the account at that day's balance (same in the old app).
- Top bar titles "Asset register" and "Big purchase planner" (p3's notes; not in the brief).
