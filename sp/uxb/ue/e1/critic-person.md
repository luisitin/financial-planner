# e1 "Remove with Undo, everywhere": the person on a phone

Critic: independent, did not read build.md. Old app = base 6a1ff21 (port 9775), new app = worktree HEAD fc1f2fb (port 9774);
static copies on 9776 / 9777 for Settings as the owner's phone sees it. All servers stopped (checked: nothing on 977x).
Everything below was done with a real touch in the sandbox, one browser at a time, a person's pause (about a second)
between taps. Scripts, logs and 458 screenshots:
`$SP/uxb/ue/e1/crit-person/`
(`b1.mjs b2.mjs b3.mjs v1.mjs seq.mjs seq2.mjs settings.mjs contrib.mjs`; logs `b1.json b2.json b3.json v1.json
seq-S1-S2.log seq2.log`; pictures in `shots/`, named `<walk>-<old|new>-<0before|1open|2removed|3undone>.png`).

## Verdict in one paragraph

Plainly better on almost every page: 46 walks of a removal (or a bulk action) in the new app took the thing out at once,
showed a green line that names it with a 73x44 Undo in view, and the Undo put the plan back exactly (compared key by key).
The old app asked through the grey pop-up 40 times in the same walks and offered an Undo on none of the removals. Nothing
scrolls sideways at 390 or 320, Largest text and dark both hold, hidden amounts stay hidden in the green line. But it is
not finished: one page pair is now more dangerous than before (Statements and Import: two buttons called "Undo" a thumb
apart that do opposite things, and the wrong one costs transactions for good), two changes are worse than the question
they replaced in a likely case (People's retirement-age typo; the Goal prioritizer's way back below the screen), and
"everywhere" is not true yet on two pages of this track's own list.

## Who and how

Households (invented): the family of Ana, Bo and Cy (with bank lines, policies, contacts, papers, gifts, offers...); Lee's
investments household; the retired couple; Ruth (one pension); Sam (single, one renters policy); the renter with debt (one
goal: the last thing on the page); a nearly empty plan (one person, one goal); a one-person crypto wallet; a family with
two children's allowances. Old and new at 390x844 light for every walk; new again at 320x568 with Largest text (8 walks),
320 dark (3), 390 dark (11), amounts hidden (5), other households (7).
Not walked, and so not judged: the AI sorter (needs the helper on a computer), Goal seek "Use age N" and Withdrawal order
"Use this mix" (I could not reach their buttons with the fixture households), Backups "Put this copy back" (PC only; its
view is unchanged by this track, its question reads plainly in the code).

## Item by item: old against new

| Brief item | Old (base) | New | Verdict |
|---|---|---|---|
| (1) one kit call | - | every converted page says "X removed." + Undo the same way; 74 of 74 in tests/ue-e1-remove-undo.test.mjs pass | better; see P2, P7 |
| (2) Ledger delete | pop-up `Delete "Green Cart Grocery" on 7/8/2026?`, then "Deleted Green Cart Grocery, 7/8/2026." no Undo | "Deleted Green Cart Grocery, $3.17 on 7/8/2026." + Undo; "Green Cart Grocery is back." | plainly better (the figure is the thing a person checks) |
| (2) Rules | pop-up "Remove this rule?...", "Rule removed." | "Removed the rule for “corner market”. Transactions it already filed keep their category." + Undo | plainly better |
| (2) Categories remove / hide / combine | pop-up "2 transactions use Coffee. They will become uncategorized. Continue?" | "Coffee removed. The 2 transactions that used it have no category now." + Undo; hide and combine the same | plainly better |
| (2) Categorize one payee | "Lakeview Books filed under Groceries (6 transactions)." at the top, 5 s, no word of the rule, no Undo | where the row stood: "Filed under Groceries: 6 transactions from Lakeview Books. Every Lakeview Books from now on goes there too." + Undo that takes back the lines and the rule | plainly better; the best screen of the track |
| (2) File all / Link all / Remove all copies | pop-up each | at once, counted, Undo | plainly better |
| (2) Import, Statements | pop-up "Remove the 3 transactions from checking-oct.csv?" | at once + Undo that brings file, lines and balance back | better alone, WORSE with two files: P1 |
| (2) Reconcile | pop-up; line off screen (only the small echo) | line in view, names account and dates, Undo | plainly better |
| (3) Insurance policies, health | pop-up "Remove Ana's term life?" | "Ana's term life removed." + Undo | plainly better |
| (4) Goals | pop-up | "Replace Bo's car removed." + Undo, also for the last goal on the page | plainly better |
| (4) Prioritizer "Use these amounts" | pop-up listing the changes and "You can put your own amounts back afterwards" | at once; the green line names them | same or worse: the line and its button are under the screen edge: P4 |
| (5) Tax lots, holdings, employer stock, crypto | pop-up; on tax lots and employer stock the line was off screen | line in view, says what stays ("The shares stay on Holdings."), Undo | plainly better; crypto's Undo is drawn differently: P7 |
| (6) Contacts, life events, calendar, papers, kids' money | pop-up | at once + Undo ("Getting married removed, with its check marks...") | plainly better |
| (6) People: retirement age already passed | OK/Cancel question; Cancel kept the form and the typing | saved at once, said in green, Undo | worse for a typo: P3 |
| (7) Inheritance, digital, legacy, gifting | pop-up "Remove this inheritance?" then "Removed." off screen | "The inheritance from Grandma ($50,000) removed." + Undo, in view | plainly better |
| (8) Career: offers, equity shares / grants / deferred plan, business "Use these" | pop-up | at once + Undo; Business says before the tap what it replaces | plainly better; a business expense's own Remove still has no Undo: P5 |
| (9) Pensions, annuities, Monte Carlo "Keep ..." | pop-up; annuity line off screen | in view + Undo; "No other page changes." | plainly better |
| (10) What-ifs, capital gains, HSA receipt | pop-up | at once + Undo | plainly better |
| (11) Assumptions reset, Diagnostics fix | pop-up; reset line off screen | in view + Undo | better; "Fixed: 1 item changed." names nothing: P8 |
| (11) Settings erase (p13-erase-copy) | red "Erase the copy on this device" third in a column with Download and Restore | own small heading "Start over", "Download a copy first: this cannot be undone.", red "Erase my plan from this phone"; question says what is lost | plainly better (shots/settings-old-390.png, settings-new-390.png, -390dark, -320L) |
| (11) Restore from a copy | "Replace your plan with plan-...json? Your plan as it is now (...) will be replaced." | "...Everything in your plan now (...) is replaced by what is in that file. You can undo it right after, on this page." | better |

## The changed screens, whole

- First view: unchanged everywhere except Settings, where "Your data" grew by one small section (413 px against 346). Fine.
- Where the eye lands: after a removal the green line is the newest thing on screen on 45 of 46 walks (not the prioritizer).
- One filled button: the Undo is outlined everywhere; no page gained a filled button.
- Taps: every Undo is 73x44 (83x47 at Largest); People's own is 60x44. Nothing off the side at 390 or 320 (page width = screen width on every walk).
- Back and reload (Goals, seq.mjs S3): the line and its Undo are still there 8 s later, after opening "+ Add another goal", after going to another page and Back, and after Back then Forward; the Undo still works then. After a reload the Undo is gone (the goal stays removed), as in any app. Two taps on Undo 250 ms apart put the policy back once.
- Dark, Largest, hidden amounts: all read well; the masked line says "Deleted Green Cart Grocery, $••• on 7/8/2026."

## Findings

### e1-P1 (severity 4) Statements and Import: two "Undo" buttons a thumb apart; the wrong one deletes a second file's transactions and the first can no longer be brought back
Steps: family with bank lines and two files on record (visa-nov.csv, 2 lines; checking-oct.csv, 3 lines). Open
Transactions > Statement reader (or Import > Past imports). Tap "Undo" on visa-nov.csv. The green line "Removed the 2
transactions from visa-nov.csv. [Undo]" appears on top of the list; 77 px under its Undo is the row button of
checking-oct.csv, also called "Undo" (shots/h-two-statements-new-2removed.png, S1-statements-two-undos.png). Meaning to
take the removal back, tap that one.
Saw (seq-S1-S2.log): no question; 127 of 132 lines left, no files on record; the first green line is replaced by "Removed
the 3 transactions from checking-oct.csv. [Undo]". The only Undo left brings back checking-oct.csv alone: 130 of 132, and
visa-nov.csv's 2 transactions are gone for good. In the old app the same slip met a question ("Remove the 2 transactions
from visa-nov.csv?").
Why it matters: the brief asked that deleting a statement or an import be undoable or keep a plain question. It is
undoable only until the next tap, and the row button's name invites that tap.
Fix: call the row button what it does ("Remove" or "Take these 3 out"), never "Undo"; and do not let a second removal
throw away the first one's Undo (see P2).

### e1-P2 (severity 3) Two removals in a row: only the last can be undone, and the first line goes without a word
Steps: Household > Contacts with Pat Example and Kim Sample. Remove Pat ("Pat Example removed. [Undo]"), then Remove Kim.
Saw: one line, "Kim Sample removed. [Undo]"; Undo brings Kim back; Pat cannot be brought back (seq-S1-S2.log S2,
shots/S2-contacts-two-removed.png). Same by construction on every page that keeps one `pending` (all of them).
Why: with the question gone, clearing out a list is three quick taps; the promise on screen ("Undo") quietly ends for
everything but the last. The old app had no Undo at all, so this is still better than before, but it is the one place
the new pattern can lose something a person believes they can get back.
Fix (kit, one place): keep the earlier line when another removal follows on the same page ("Pat Example and Kim Sample
removed. Undo" taking back both, or two lines), until the person leaves the page.

### e1-P3 (severity 3) People: a typo in "Retirement age" now costs the whole form
Steps: People > Bo > change Name to "Bo Lee", Plan to age to 97, and type 35 for 65 in Retirement age > Save changes.
Old: question "Bo Lee is 38 now and the retirement age is 35. Is Bo Lee already retired? OK saves it that way; Cancel lets
you change it." Cancel: nothing saved, the form still open with all three boxes as typed.
New (seq2.log): saved at once, Bo shows "age 38 · retired", green line "Changes saved. Bo Lee is 38 now and the retirement
age is 35, so the plan counts Bo Lee as already retired. If that is not so, tap Undo and change the age. [Undo]". Undo
puts back the name and the plan-to age too and leaves the form closed ("Put back as it was."): the person opens Bo again
and types all three boxes again (shots/hh-people-retired-new-2removed.png, people-typo-new-after-undo.png).
Fix: keep the save, but give the line a button that fixes the one thing: "Change the age" opens Bo's form as saved with
the cursor in Retirement age; or have Undo reopen the form holding what was typed.

### e1-P4 (severity 3) Goal prioritizer: after "Use these amounts" the way back is under the bottom of the screen
Steps: family > Goals > Goal prioritizer > tap the filled "Use these amounts".
Saw at 390x844: four goals' monthly amounts change at once; the green line starts at y=790 and ends at y=958, so one line
of it shows; "Put back my amounts" is at y=901 to 945, off the screen (shots/goals-prio-new-2removed.png, b1.json). At
320 with Largest text the button is two lines tall and cut by the screen edge (494 to 569 of 568,
shots/v320L-prio-new-2removed.png). With amounts hidden the same. The old app's button was also cut (y=833), but its
question had already listed the changes and said "You can put your own amounts back afterwards."; that sentence is gone.
After "Put back my amounts" at 320 the line "Your own monthly amounts are back." is off screen too (small echo only).
Fix: bring the line into view as the kit's Undo lines do (it is hand-built here), or draw it above the list.

### e1-P5 (severity 3) Not everywhere yet: two removals on this track's own pages, and one next door, still go with no Undo
- Career > Business > "The business" > Remove beside an expense: old and new the same: gone at once, "Paper removed. After
  tax the business now leaves you about $3,423 a month." drawn off screen (only the small echo), no Undo (b2.json
  car-business-expense). The same page's "Use these" was converted.
- Transactions > Transfers > "Unlink": gone at once, "Unlinked: $250.00 from Chase checking to Visa card. Both lines count
  again; give them a category on the Ledger.", no Undo, though "Link" on the same card now has one (b3.json tx-unlink).
- Outside this track's file list, for the lead: Retirement > Contributions > "Remove this contribution" says "Contribution
  removed." (names nothing), has no Undo, and in my walk turned the retirement answer from "lasts to the end" to "runs out
  before the end", with the green line off screen (contrib.mjs). docs/CONVENTIONS.md now says every Remove has an Undo.

### e1-P6 (severity 2) On most pages the line is at the top of the page, not where the row stood, and the screen jumps there
Tax lots: the lot was at scroll 1,411 of 4,079; after Remove the screen is at 329 showing the line; after Undo it stays
there, the lot that came back is a long scroll away. Employer stock 1,152 to 14, Job offers 606 to 14, Reconcile 325 to
14; Ledger shows the line above the list (the July line's place is lost, as before). Categorize, Equity, HSA receipts and
Crypto do draw it where the thing was, and those read best. Better than the old app (where on tax lots, employer stock,
offers, gifting, inheritance, annuities, assumptions and reconcile the line was off screen), but the decided pattern
(Expenses) is "where it was".

### e1-P7 (severity 2) The Undo is drawn four ways, and says four things after
Inside the green line on its own row (nearly all pages); Crypto: a loose outlined button under the line for a sale and a
reward (shots/inv-crypto-sale-new-2removed.png, vD-crypto-new-2removed.png); People: inside the sentence, 60 px, 17 px
type beside 19 px text at Largest (shots/v320L-people-new-2removed.png); Prioritizer: "Put back my amounts". Afterwards:
"X is back." / "Undone: the sale is back, on your list and on Capital gains." / "Put back as it was." / "Taken back: your
spending is as it was." / "Back as it was before the fix." / "Undone. The expenses are back as they were." One call was
the point of item (1); these four pages still build their own.

### e1-P8 (severity 2) Words
- "New hire units is back." (Equity), "Glasses is back." (HSA receipt): the kit's "`<name>` is back." with a plural name.
  Better: "New hire units: back on the list."
- "100 shares removed." (Equity purchase-plan shares): which? The row says "100 shares bought Jun 30, 2025"; say that.
- "Fixed: 1 item changed." (Diagnostics): names nothing. The button said "Make it the household's"; say "Ana's salary now
  counts as the household's."
- "Northside job is removed." beside every other page's "X removed."
- Past imports / Statements read so far: the row button "Undo" (see P1).
- Settings: the line says "this cannot be undone", the question "cannot be brought back": pick one ("cannot be brought back").

### e1-P9 (severity 2) After Undo at 320 px the line that says it is back can be off screen
Categorize at 320 (Largest and dark): after Undo, "Lakeview Books is back on the list to file, and the rule is gone." is
drawn at the top of the page while the screen is at scroll 494 or 342; only the small echo at the foot shows it (v1.json
v320L-categorize, v320D-categorize). At 390 it was in view only because the page had not scrolled.

### e1-P10 (severity 1) Goals: with the last goal removed the green line sits about 9 px above the "Add a goal" heading
shots/h-onegoal-new-2removed.png: the line and the heading read as one block. A normal gap, as on Policies, would do.
