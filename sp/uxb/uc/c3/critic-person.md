# c3 critic: the person on a phone

Worktree `uxb/uc/c3/wt` at 370da5f (14 commits on 0ab3d75), against the read-only copy `uxb/uc/base`.
Both served side by side (old on 9724, new on 9725; both stopped by pid at the end). Nothing in the worktree was edited.
Scratch scripts, sweeps and screenshots: `uxb/uc/c3/crit-person/` (pictures in `shots/`, "old | new" side by side).

## What was done

- Text and control sweep of 36 routes, old and new, as a new phone (plan null), Sam mid-setup, the family, Pat and Lee,
  the retired couple, Ruth, the freelancer, Sam, Jordan, the renter with debts, and the three fixture plans that hold
  funds, sales and a pension (`s-all`, `s-more`, `s-data`, `s-ss` .json/.txt).
- Side-by-side pictures at 390 and 320 px, light and dark, Largest text, amounts hidden (`shots/i1-*` to `i13-*`).
- Walks with real taps and typing on the new app (and the old where it matters): `w1` needs block, `w2` limits,
  `w3` estimated payments, `w4` forecast, `w5` health score, `w7` capital gains, `w8` investments, `w9` pensions,
  `w10` annuities, `w11` policies, `w12` goal seek over time, `w13` house, `wmore` the optional fold, `whide` hidden
  amounts, `w320` overflow and tap sizes at 320 / Largest.
- Not done: the unit tests (the lead runs them), desktop widths, the Federal estimate's own headline (the brief leaves
  it to batch ub).

## Item by item: better, the same, or worse

| # | Item | Verdict for a layperson | Why |
|---|------|------------------------|-----|
| 1 | Retirement "needs" block | **Plainly better** on the 11 pages that got it; **unchanged** on 4 | One heading, one button, a checklist; 30 fewer words. But "Will the money last?" itself, Stress tests, Goal seek and Financial independence still show the old wall (P6). |
| 2 | Contribution limits | **Plainly better** | New phone: 36 words and one button instead of 298 words and "You can put up to $7,500". With data the answer leads; rules are one tap away. |
| 3 | Estimated payments | **Plainly better**, one new trap | A question instead of "$1,241 behind: pay it now" on $0 nobody typed. "No, none" cannot be taken back on the page (P7). |
| 4 | Forecast | **Better for no payday / no bills; worse for pay on file** | The freelancer loses a false alarm. Sam, whose pay is typed, loses a calm correct forecast and is asked "When are you paid?" (P5). |
| 5 | Plan health score | **Plainly better** on the page; **not finished** off it | "No score yet" with one button. Plan summary still prints the withheld score (P1); a score still shows over two "Not scored yet" rows (P2). |
| 6 | Yearly review | **Plainly better** | 28 words and one button instead of "0 out of 100 (needs work)" under Print. |
| 7 | Capital gains | **Better first view; one thing lost** | Question, one useful sentence, the form. The "If you sold one more thing" calculator is gone until a sale is in the plan (P8). |
| 8 | Investment pages | **Plainly better** on four pages; siblings unchanged | One tap to the first box (it was two, not three). Fees, Asset location, Rebalance, Glide path still say "Add holdings" (P14). |
| 9 | Pensions | **Better** | Empty: one line, one button. With people: four boxes. The 85-word hero stayed and Add is still off the first screen (P9). |
| 10 | Annuities | **Plainly better** | One line, two boxes, the button on the first screen; the answer sentence leads once a quote exists. |
| 11 | Policies | **Much shorter; worse in two ways** | Three boxes and Add on the first screen. But a policy can no longer be added without "what it pays" (P3), and the kind is a dropdown, not chips (P10). |
| 12 | Goal seek | **Slightly better** | "being worked out" instead of "about ... a month". The longer waiting headline makes the page jump when the answer lands (P13). |
| 13 | Saving for a home | **Better** | The invented home is called an example and one box makes it yours. Loose ends in P12. |

Full plans are untouched: every page with holdings, sales, a pension or a real score rendered the same text old and
new (`s-data`), apart from Goal seek's waiting line and Contribution limits (shorter, same figures).

## The changed screens as a whole

- **Simple first view:** yes almost everywhere. Exceptions: Pensions with people (hero wall), Capital gains (a 60-word
  help line under "Cost"), "Will the money last?" (untouched).
- **One filled button:** holds on every new first view. Estimated payments' question and the thin forecast have none
  (two equal answers / two rows), which reads right. House has none in the example state.
- **Taps:** every new control is 44 px or more at 390, 320 and Largest (`w320.txt`); no new sideways scroll. The shell's
  "Continue your plan: ..." row overflows at 320 px Largest in both old and new (349-367 px wide): not this batch's.
- **Way back:** the top bar's back chevron and the phone's Back return to the same place on every walk.
- **Saves confirm where the eye is:** Policies, Pensions, Annuities, Capital gains, House (green line in view);
  Estimated payments' "No, none" confirms in the bottom toast.
- **Typing survives Back and reload:** Pensions, Policies (inside the fold too), Annuities, Capital gains.
- **Dark, Largest, amounts hidden:** no regressions found; no amount stays readable that the old page hid.

## Findings

Severity 1 cosmetic to 5 wrong money, lost data, a broken promise or a page made worse.

### c3-P1 (3) Plan summary still prints the score the Health score page withholds
Steps: Sam mid-setup or the freelancer; open Plan health score ("No score yet"); open Reports > Financial plan summary.
Evidence: summary's first paragraph "Plan health: 21 out of 100 (needs work)." and the heading "Plan health: 21 out of
100" (freelancer: 18). `w5.mjs` output; `modules/reports/plan-summary/view.js` has no `notYet`. The brief asked for
exactly this check; the page is not in a frozen folder.
Fix: read `notYet` the way the yearly review does: "Plan health: no score yet (it needs what you spend)", no points table.

### c3-P2 (3) A grade over two "Not scored yet" rows
Steps: Sam mid-setup plus one must-pay bill (rent); open Plan health score.
Evidence: `shots/i5-sam-rent-score-new.png`: "Needs work: 43 out of 100", then "Retirement on track: Not scored yet."
and "Protection: Not scored yet": 40 of the 100 points. The brief's second gate ("two or more parts cannot be measured")
counts these as one cause, so the score shows.
Fix: count what the person sees. Two rows saying "Not scored yet" means "No score yet"; or keep the number and drop the
verdict: "43 so far. 40 points are not scored yet."

### c3-P3 (4) Policies: a policy cannot be added without "what it pays"
Steps: family; Policies; pick Auto; open More details; premium 120; Add this policy.
Evidence: new app refuses ("Type what it pays; the policy's papers say it."), focus on the box. Old app, same policy
with a name: "Car insurance added." (`w11b.mjs`). For Health the box asks "What does it pay if the worst happens?" and
the help answers "the out-of-pocket maximum", which is what the person pays.
Why it matters: the premium is the figure people know; a liability limit is not. Someone listing what their insurance
costs is now stopped.
Fix: require the amount only for life, disability and care; for the others accept either figure, and word the box per
kind ("Liability limit, if you know it").

### c3-P4 (3) "Show every box in forms" is ignored on Policies and Annuities
Steps: Settings > How much to show > tick "Show every box in forms" (or `?more=boxes`); open Policies, Annuities.
Evidence: `wmore.mjs`: Policies shows 3 boxes, Annuities 2, fold shut; Pensions and Legacy open all. The views pass
`moreOpen: false`, which the kit treats as "the page decides" over the switch.
Fix: pass `moreOpen: undefined` for a new item (the kit already keeps it shut unless the switch, a tap or a held value
opens it).

### c3-P5 (3) Forecast asks "When are you paid?" of someone whose pay is typed
Steps: Sam mid-setup (pay every two weeks on file, no bills); open Cash-flow forecast; tap "When are you paid?".
Evidence: `shots/i4-forecast-sam-320d.png`: old "The lowest point in the next 90 days is $2,000 ... No shortfall
expected", new "Not enough to go on yet. The forecast needs your payday and your bills". The row lands on Income, which
shows "Sam's pay, $48,000 a year, paid every two weeks" and nothing to fix (`w4.mjs`). With pay and one bill the page
still says it needs "your payday and your bills"; it turns at two bills.
Fix: show a row only for what is missing; with pay on file say "Add your bills to see the lows", and keep the calm
forecast in view once pay and any bill exist.

### c3-P6 (3) "Will the money last?" and three more pages keep the old wall and four chips
Steps: new phone; open Will the money last?, Stress tests, Goal seek, Financial independence.
Evidence: `shots/i1-projection-empty-390.png`: 105 words, a three-bullet list, four buttons (one filled) and a fold,
identical old and new. Stress tests and Goal seek still list three "pages" and send to "Will the money last?" first.
The new checklist's row 3 lands on this page.
Fix: draw the same block there (it already imports `needs.js`); on the hub keep only the spending box below it.

### c3-P7 (3) "No, none" writes to the plan in one tap and cannot be taken back there
Steps: retired couple; Estimated payments; tap "No, none".
Evidence: `w3.mjs`: the page turns to "$1,241 behind: pay it now"; no Undo, no "Change" (ways to change the answer:
none). The two chips sit 8 px apart. The only way back is Federal estimate > "Figures the plan cannot see", whose
status still reads "none typed".
Fix: a quiet line under the headline, "You said no tax was taken out. Change", and Undo in the green line.

### c3-P8 (3) Capital gains: nothing can be tried before a sale is added to the plan
Steps: family (no sales); Capital gains.
Evidence: `shots/i7-cg-family-390.png`: old had "If you sold one more thing" (+$10,000: extra tax $1,560, you keep
$8,440); new has only the sale form, and "Add sale" changes the Federal estimate. The hero asks "Selling something this
year?" and the page can no longer answer "what would it cost" without committing.
Fix: keep the calculator one quiet tap away while there is no sale ("Try a sale first").

### c3-P9 (2) Pensions with people: the wall of words stayed, Add is off the first screen, the fold has no name
Evidence: `shots/i9-pensions-family-390.png`: the same 85-word hero; "Add pension" at y 879 of 844 (`w9.mjs`). The hero
promises "monthly or as a lump sum, and whether to keep paying a partner"; both boxes are now under "More details
(optional)". The brief asked for the fold "named for what it holds"; the kit has `moreLabel`.
Fix: one line in the hero (as Annuities got); label the fold "Lump sum, survivor and raises (optional)".

### c3-P10 (2) Policies: the kind is a dropdown showing "Term life", not chips
Evidence: `shots/i11-policies-empty-390.png`. The old hero listed "life, disability, long-term care, health, home, car,
umbrella"; the new one does not, and the list is hidden in a select. Under "Term life" the first help line reads "a home
you rent to others needs a landlord policy, not a homeowners one".
Fix: chips for the common kinds with "Other" opening the list; show the landlord line only for Home.

### c3-P11 (2) After the quick add, Policies leads with "$0 Premiums a year"
Evidence: `shots/i11-after-add-new.png`: first tile "$0 Premiums a year, $0 a month", row "no premium".
Fix: no premium tile until one is typed; the row says "Add what it costs".

### c3-P12 (2) Saving for a home: an instruction with no box, a stale sentence, one unlabelled example figure
Evidence: `shots/i13-house-family-390.png`. (a) "Type what you can save a month to see when you get there." but that
box is inside the shut "The figures". (b) "Put the home you have in mind in the figures below and save" although the
price box is now above and saves by itself. (c) "This home a month $2,220" in "What your income supports" is the
invented home's figure, two cards above "Example, not yours". (d) "Type it and leave the box" is not how a phone talks.
Fix: a second box "What you can save a month" beside the price; drop (b); caption (c) "an example home"; "Type a price
and tap Done".

### c3-P13 (2) Goal seek: the page jumps when the answer lands, and the dots are still in the headline
Evidence: `shots/i12-goalseek-timeline.png`: the waiting headline is three lines at 390 px (old: two), the answer two,
so everything below moves up about 27 px under the thumb. The h1 reads "Working out how far each change can go... a few
seconds."
Fix: a two-line waiting headline with no dots ("Working out how far each change can go"), "a few seconds" in the lede.

### c3-P14 (2) Investment siblings keep the old ask; the new sentence does not follow the plan
Evidence: `s-all.txt`: Fees and Asset location "Add holdings", Rebalance "Holdings" / "Allocation", Glide path "Add your
holdings", Performance "Add an investment account" (no arrow, different route text). On the four converted pages the
family, who have accounts, still read "Start with the account you invest in; then the funds inside it." over "Type your
first fund".
Fix: `firstStep()` on the siblings; with an account, "Your accounts are in. Now the funds inside them."

### c3-P15 (2) The needs block: a dead highlighted row, and more rows than needed for one missing thing
Evidence: `w1.mjs`: row 1 (bold, filled number) does nothing on tap while rows 2 and 3 are links. With one thing missing
the old page was a sentence and a button; the new adds a heading and three rows, two struck through
(`shots/i1-early-sam-390-largest.png`). Required withdrawals says "the plan needs a few answers first" over "1 thing to
go"; Chance the money lasts says "1 thing to go" under a notice asking for Social Security too. "First, 3 things" has no
verb and, on Chance the money lasts and If history repeated itself, no line saying what the page is for.
Fix: make row 1 a link too; for one missing thing show the button and "2 of 3 done"; "This page needs 3 things first".

### c3-P16 (2) The alarm survives inside "The figures"
Evidence: `shots/i4-figures-open-freelancer.png`: under "Not enough to go on yet" the open fold begins with a second
hero, "Short on 11/29/2026 ... Move money in before then", and cards nested in a card.
Fix: inside the fold draw the figures without their hero.

### c3-P17 (2) Estimated payments: a penalty hint under a question that has not been answered
Evidence: `shots/i3-est-retired-390.png`: the blue box "Type last year's total tax and income below: paying 100% of last
year's tax ... avoids a penalty" is the loudest thing under "Has any tax been taken out...?".
Fix: hold it until the page says estimates are needed.

### c3-P18 (1) Fold and button names
- "3 more limits" on a page that shows no limit (new phone), and its body repeats the 401(k), IRA and HSA limits:
  "This year's limits".
- "7 more parts" where none is shown: "The 7 parts".
- People with no income: heading "Add who earns the money to see your room" over the button "Add your pay".
- One link, three labels: "Add the people in your home", "Add who is in your home first", "Add people".
- "Add what you'll spend" lands on a button reading "Type what you'll spend".
- Yearly review: "Annual review pack", "Your year in review" and "Your yearly review" on one screen.
- Capital gains: the 60-word rental-depreciation help under "Cost" is now on the first screen; fold it.

## For the lead

- P1, P3, P4 and P5 are the ones to fix before landing; P2, P6, P7 and P8 are judgement calls where the build followed
  the brief's letter and the result still reads wrong on a phone.
- Items 2, 6 and 10 are clean wins and need nothing.
- Pre-existing, not this batch: the "Continue your plan" row runs off a 320 px screen at Largest text.
