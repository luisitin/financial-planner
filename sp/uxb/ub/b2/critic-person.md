# ub / b2 (the shell) -- critic: the person on a phone

Worktree judged: `uxb/ub/b2/wt` at 9b13871 (ten commits on 43cb4f0). Old app: `uxb/ua/base` (43cb4f0).
Both served side by side (ports 9944 new, 9945 old; both stopped). Phone emulation 390x844 and 320x568, light and
dark, `?look=largest` and `?look=hide`, households: the typed-in family of the j2 walk (st29), the fixture family
(Ana and Bo), Sam, Ruth, Pat and Lee, the freelancer, and the blank plan. Nothing in the worktree was edited.
Scripts, logs and screenshots: `uxb/ub/b2/crit-person/` (`*.mjs`, `*.log`, `shots/`). `build.md` was not read.

## Verdict

Better than the old app on eight of the eleven items, and plainly so on five (the blank screen, the way-on row, the
note of "Show me where", the save said twice, the text size). Three things are not finished and two screens are
worse than before: the "names the guess" half of item 5 cannot happen in the real app, the Emergency fund step now
ends with no filled button, and the amber "was not saved" line speaks wrongly on calculators and on edits. Search
is better for the words in the brief and worse for a handful of everyday words. Nothing lost data, no figure moved,
nothing scrolled sideways.

## Item by item (old against new, screenshots read side by side)

| # | Item | Judgement | What I saw |
|---|------|-----------|------------|
| 1 | Blank screen after Add / Remove | **Plainly better** | Typed-in family: after Remove the old screen held under 40 characters for 783 ms (Expenses) and 733 ms (Income); new 0 ms. After Add the new row was on screen at 911 / 895 ms, now 279 / 167 ms. Net worth: no blank either way. Fixture family: 89 / 93 ms blank before, 0 after. After Remove on Expenses the green line is now under the top bar where the list is (it was a note at the foot of an emptied screen). Eighteen other list pages tried (seven took the add): same end place and same notice in both apps. `f25-st29.log`, `f25-family.log`, `lists-family.log`, `shots/cmpS-rm.png`, `cmpS-add.png`, `cmpF-*.png` |
| 2 | Search: Best matches, plain words | **Better, with a flaw** | "debt", "spend", "car loan", "my debts", "what I owe", "credit card debt", "died", "widow", "if my partner died", "move house", "bigger house", "large print", "font", "am I ok" all open with the right page (old: Rental analysis for "car loan", nothing for "died", "widow", "large print", "am I ok"). But the block is filled with weak hits for other words (b2-P8) and repeats pages (b2-P9). `menu-family.log`, `menu-family2.log`, `menu-family3.log`, `shots/cmp-menu-a.png`, `cmp-menu-b.png` |
| 3 | Debts under Debt; topic name | **Better in the menu only** | The menu's Debt topic lists Debts first (9 rows). All pages and Help still list Debt without it (b2-P14). "Own and owe" is understood but clipped; "What you own and owe" is already the app's own phrase elsewhere. `misc2-family.log`, `shots/cmp-misc.png` |
| 4 | Way-on row | **Plainly better** | Freelancer on Expenses: the dead link is now the sentence "You are on the next step of your plan: enter what goes out." Empty Monthly check-in, Next best action, Plan health score, Our guesses: "Set up my plan" once. `wayon.log`, `shots/cmp-wayon.png`, `cmp-wayon2.png` |
| 5 | "1 of our guesses moved with it." | **Better, half built** | The sentence is gone (typed-in family: "Piano lessons added.", "Weekend tutoring added."). The promised naming of a guess shown on the page never happens (b2-P1). `moved4.log`, `moved3.log` |
| 6 | One slim strip, one name | **Plainly better on room; names not finished** | Strip 30 to 76 px (card was 199 to 248 px); the family's $3,884 starts about 180 px higher. Strip, foot card, top bar and Next agree. The two links share one baseline. "All steps" still lists every step by another name (b2-P4), search does not know five of the names (b2-P5), "Add it ›" is a 16 px target (b2-P3). `steps-*.log`, `steps-matrix.log`, `shots/cmp-step-month.png`, `cmpT-1..3.png`, `cmpM-1.png`, `cmpM-2.png` |
| 7 | Next outlined while a form is open | **Better on Your month, worse on Emergency fund** | Expenses with the add form or a row's edit form open: Add expense / Save changes filled, Next outlined, filled again on Cancel and after Add. Emergency fund: Next is outlined for good (b2-P2). `misc-family.log`, `misc2-family.log`, `forms.log`, `shots/cmp-misc.png`, `cmp-step-cushion.png` |
| 8 | "Show me where" note | **Plainly better** | 8 to 12 words under the top bar, no button, gone by 6 s and at the first tap (old: the whole task, 15 to 31 words, pinned to the bottom with OK for 9 s). At 390 px the link is no longer offered where the place is already on screen. One sentence is wrong for a household with no guesses (b2-P10). `toast.log` (old), `toast-after*.log`, `shots/cmpToast.png` |
| 9 | Typing left behind | **Better by the menu and "Continue your plan"; flawed** | The old app said nothing; the new page opens with "Piano lessons ($90) on Expenses was not added." and two outlined buttons; going back finds the typing, Let it go forgets it, Back / Forward / reload say nothing and keep the typing, hidden amounts read "$•••". Flaws: b2-P6, b2-P7, b2-P11. `leave-after.log`, `leave-after-matrix.log`, `alarms-sam.log`, `shots/cmp-leave-a..d.png` |
| 10 | Save said twice | **Plainly better** | Pat and Lee, Retirement settings, $3,350: old, the green line half under the top bar and the same 22 words in a box over the bottom, still there at 7 s; new, the line whole at 68 px under the bar and no box. The one-word "Saved." case did not arise in my runs (not verified). `echo-patLee.log`, `shots/cmp-leave-d.png` |
| 11 | Text size | **Plainly better** | Two taps from any page; 44 px buttons; the menu stays open and grows; Settings > Screen agrees both ways; kept over a reload; fits at 320 px and at Largest; dark is fine. Flaw: b2-P12. `text-ruth.log`, `shots/cmp-text.png` |

## The changed screens, judged whole

- **First view simple, eye on the one thing:** yes on every step page; the answer now starts where the instruction
  card was.
- **Plain words:** objections quoted in b2-P6, b2-P10, b2-P11, b2-P14.
- **Next step obvious:** yes, except Emergency fund (b2-P2).
- **A way back:** yes. Back from a step returned to the place left (y 1271 of the family's Your month); Back from
  the amber line's page finds the typing.
- **Every save confirms itself where the eye is:** yes on the pages tried; unchanged where the old app was right.
- **Sideways scroll:** none measured at 390 or 320, usual or Largest, on any changed screen.
- **44 px taps:** all but "Add it ›" in the strip (b2-P3).
- **Exactly one filled button:** not yet (b2-P2 none; b2-P13 two).
- **Back and reload keep place and typing:** yes (`leave-after.log` case J; `text-ruth.log`).

## Findings

Severity 1 (cosmetic) to 5 (wrong money, lost data, a broken promise, a page made worse).

### b2-P1 (4) A moved guess is never named: the new sentence cannot appear in the real app
Steps: in the served new app, ask `core/shell-words.js` `movedWords()` with the app's own merged estimators
(`crit-person/moved3.mjs`).
Evidence: all 54 real estimators carry `page` as a function (`page: () => "#/balance/liabilities"`); `movedWords`
reads it with `String(e.page)`, so it never equals the page. For five guesses that are shown on the page asked
(credit card payment and mortgage payment on Debts, retirement savings on Net worth, rent on Expenses, 401(k) on
Retirement contributions) it returned "" every time (`moved3.log`). `tests/ub-b2-shell.test.mjs` passes because it
feeds invented estimators whose `page` is a string. CHANGELOG and docs/CONVENTIONS.md say "a guess shown on the
page being saved is named with its old and new figure".
Fix: read the page as `typeof e.page === "function" ? e.page(plan) : e.page`, and test with the merged registry.

### b2-P2 (3) Emergency fund step: Next is outlined although the screen has no other button
Steps: family (also Sam, renter with debt): open Your plan's step "Emergency fund", scroll to the foot.
Evidence: old: "Next: Life insurance for your family ›" filled. New: outlined, no filled button on the screen,
under the words "Read it, then go on. Nothing to type here." The page keeps a small form ("Save the new balance")
about 1,500 px higher, always open, so Next never fills. `forms.log` ("family cushion: Next OUTLINED ... foot
screen filled: []"), `shots/cmp-step-cushion.png`.
Fix: outline Next only while the open form's own button is on the same screen as Next, or only for forms the person
opened.

### b2-P3 (3) "Add it ›" in the new strip is a 45 x 16 px tap target
Steps: blank plan, step Your month or Emergency fund; freelancer, step Your retirement; 390 px.
Evidence: `steps-blank.log`: "Add it › [206,101 45x16]", "[327,101 45x16]"; `toast-after.log`: freelancer retire
"h":16. The old top card had no link there; the foot card's "Add it" is 44 px, as the design log of 2026-11-06
requires. At 320 px with Largest text the link breaks over two lines.
Fix: give the strip's link the 44 px inline-flex the foot card's has, or drop the strip's copy (the foot card says it).

### b2-P4 (3) "All steps" still calls every step by another name
Steps: family, any step, foot card, "All steps ›".
Evidence: strip, top bar and foot say "Step 2 of 8 · Your month"; the list reads "2 See what's left each month",
"3 See when your debts are gone", "4 See your emergency fund", "5 Check life insurance for the people who count on
you", "6 See if your money lasts", "7 See what college could cost", "8 See this year's tax: refund or bill"
(`names-family.log`, same in both apps).
Fix: lead each row with the step's name ("Your month"), the longer line as its subtitle.

### b2-P5 (3) Five of the names now in the top bar are not found by search
Steps: menu, Find a page, type the name the top bar shows.
Evidence (`menu-family2.log`): "your retirement": no Best matches, the page is 7th; "where to take money from":
Required withdrawals, Money before 59½ (the step's page is absent); "the yearly amount the law requires": "No page
matches"; "what would help": Document reader, Glossary, Voice notes ...; "life insurance for your family": Best
match People. Only "your month" and "your debts" were added.
Fix: add every step's `name` to its page's plain words (a test can keep the two lists the same).

### b2-P6 (3) The amber line on a calculator says "was not saved" and offers "Go back and save it"
Steps: Sam: Quick answers, type 77 in "Saved for retirement", open Dashboard by the menu; the same on Big purchase
planner ("Price") and, family, House down payment ("Home price", 450000).
Evidence: "$77 on Quick answers was not saved. Go back and save it ›", "$77 on Big purchase planner was not saved.",
"$450,000 on House down payment was not saved." Those forms' buttons read "See the answer", "Compare", "Work it
out": none saves into the plan (`alarms-sam.log`, `leave-after.log` case K, `misc-family.log`).
Fix: say nothing for a form whose button does not add or save; or "You typed $77 on Quick answers and did not
tap See the answer."

### b2-P7 (3) An unsaved edit is not named, and letting it go says the wrong thing
Steps: family: Expenses, open the Mortgage payment row, change the amount to 55, open Dashboard by the menu; then
"Let it go". Sam: Update my balances, change Checking to 77, leave.
Evidence: "$55 on Expenses was not saved." (which bill?), "$77 on Update my balances was not saved." (which
account?), "$77 on Social Security was not saved."; after Let it go on the edit: "Let go. Nothing was added."
(`leave-after.log` case F, `alarms-sam.log`, `shots/cmp-leave-b.png`).
Fix: name the row or the box ("Mortgage payment: your change to $55 was not saved."); after Let it go on an edit,
"Dropped. Mortgage payment stays as it was."

### b2-P8 (3) "Best matches" is filled with weak hits, above better pages
Steps: Find a page; type the word.
Evidence (`menu-family.log`, `menu-family2.log`; old order in `menu-family3.log`): "insurance": Life insurance
needs, **Mortgage**, Healthcare before 65, Medicare (old 2nd to 4th: Policies, Term vs permanent, Disability);
"savings": **How much to take out**, Emergency fund, **Income statement**, Children's money, **Estimated payments**
(old: Emergency fund, Goals, Education); "save": **Goal seek** first; "tax": **Estate tax** second; "pay": House
down payment and Education (529) above Paycheck; "print": only Settings (the pages that print are below); "read":
Settings above Document reader; "car": Credit cards.
Fix: Best matches takes title hits and exact plain phrases only (tiers 0 to 2); never prefix or phrase-substring
hits; path-first only breaks ties between title hits; "print", "read", "letters" are too broad for Settings.

### b2-P9 (2) One page up to three times in one result list
Steps: Find a page, "car loan".
Evidence: Debts under Best matches, again under Debt, again under Own and owe; "student loan", "mortgage",
"credit" the same (`menu-family.log`, `shots/cmp-menu-b.png`).
Fix: while a word is typed, list the `also` copy once, and leave a page out of By topic when it is a Best match.

### b2-P10 (2) "Show me where" tells a household with no guesses to tap "one marked our guess"
Steps: family, 320 px with Largest text, step Your month, "Show me where".
Evidence: note "These are your bills. Tap one marked our guess to type yours."; 0 of the family's 13 bills is
marked our guess (`misc-family.log`, `toast-after-320L.log`, `shots/cmpToast.png`).
Fix: "These are your bills. Tap one to change it." unless a row carries the mark.

### b2-P11 (2) Next warns twice about the same typing
Steps: family, step Your month, type Piano lessons and 90, tap Next, tap Next again.
Evidence: first tap, red: "You typed something on this page that is not saved yet ... or tap again to leave without
it." (as before); second tap leaves; Your debts then opens with the amber line and two buttons. The person chose
to leave and is asked again (`leave-after.log` case A, `shots/cmp-leave-c.png`). At 320 px with Largest text the
amber line takes 192 to 249 px of a 568 px screen.
Fix: one or the other: with the amber line and its way back, one tap on Next can leave.

### b2-P12 (2) The text size buttons are the smallest print in the menu, and the row is two lines
Steps: menu at the usual size.
Evidence: "Usual", "Larger", "Largest" are drawn at 13 px (`--fs-sm`) under 15 px rows; label and buttons take
74 px, two lines, where the CHANGELOG says "one quiet row" (`text-ruth.log`, `shots/cmp-text.png`).
Fix: draw each button at the size it gives (15, 17, 19 px "A"), on one line after "Aa".

### b2-P13 (2) Two filled buttons remain on step pages whose own button is not in a form
Steps: family, steps Your retirement and This year's tax; blank plan, steps Emergency fund and Your retirement.
Evidence: "Check the numbers behind this ↓" + Next; "Fix it in your paychecks" + "Still to do"; "Add your accounts"
+ Next; "Add people ›" + "Still to do" (`steps-family.log`, `steps-blank.log`, `shots/cmpT-3.png`). The same as the
old app: not worse, not finished.
Fix: the same rule for any filled button of the page that is on the screen with Next.

### b2-P14 (2) Debts is under Debt in the menu only; small words
Evidence: All pages and Help list "Debt" without Debts (`misc-family.log`, `misc2-family.log`). "Let go. Nothing was
added." reads oddly: "Dropped. Nothing was added." A long name is cut at 60 letters with no mark: "Private violin
and piano lessons for both of the children on ($1,234,568) on Expenses was not added." "Own and owe": the app
already says "What you own and owe" in Help; the two more words were dropped only to keep Settings' and Help's
word counts (the builder's commit message says so).
Fix: list Debts under Debt on All pages and Help too; end a cut name with "…".

### b2-P15 (2) A long step name is three squeezed lines in the top bar on a small phone with Largest text
Steps: Ruth, 320 px, Largest, Next from "Where to take money from".
Evidence: "The yearly amount the law requires" is 57 px tall in the 56 px bar, its first line against the top edge
(`bar.log`, `shots/cmp-bar.png`); the old "Required withdrawals" was two lines. The same name is then read again
40 px lower in the strip.
Fix: a shorter name for that step ("What the law makes you take out"), or the strip alone carries "Step 6 of 6".

## Not verified
- The CHANGELOG's "about five seconds with a real finger on the glass": my taps are synthetic; I measured 0.73 to
  0.78 s of blank before and none after.
- The bottom note's one word "Saved." (a green line too tall to bring under the bar): it did not arise.
- An end-to-end case of a guess shown on the page moving with a save on that page: none arose in my walks; b2-P1
  rests on the app's own function and its real estimators.
