# ub/b2 (the shell): the fix pass after the two critics (claude-b)

Worktree uxb/ub/b2/wt on 43cb4f0. Scripts, logs and shots of this pass: uxb/ub/b2/fx/ (verify.mjs, probe-typing.mjs,
split.py, verify-after2.log, f25-before.log, f25-after.log, tests-final.log, shots/). Every fix was folded into the commit
it belongs to (fixup + autosquash); the commit messages' last lines (Agent: claude-b and the two trailer lines) and the
CHANGELOG lines are kept, and the CHANGELOG lines are corrected to say what is built now.

An earlier pass, stopped by the weekly meter (state-at-stop.md), had already folded P1, P5, P8, P9, G3 and G4. This
pass checked each of them again, then fixed the rest.

## Per finding

| id | sev | result | what is built now / why |
|----|-----|--------|-------------------------|
| b2-P1 | 4 | fixed (earlier pass, checked) | `guessPage()` reads `page` when it is a function, the way all 54 real estimators set it. The test uses the merged registry: credit card payment on Debts, groceries on Expenses, retirement savings on Net worth, and a `?show=` address all give "Our guess for ... went from ... to ...". |
| b2-P2 | 3 | fixed | Next is outlined only while another filled button of the page is on the screen with it (`outlineNext`), checked again on scroll. Family, Sam, Emergency fund step: "Next: Life insurance for your family ›" is filled at the foot (verify-after2.log; shots/next-family-cushion-after.png). |
| b2-P3 | 3 | fixed | The strip no longer repeats "This step needs ... Add it ›". It is said once, in the foot card, with its 44 px "Add it ›". Blank plan: strip 76 px on Your month, 30 px on Emergency fund. |
| b2-P4 | 3 | fixed | All steps on the path lists "2 Your month" (with "See what's left each month" under the next step only), then "3 Your debts" ... "8 This year's tax" (shots/allsteps-after.png). Word count of overview/guide unchanged or lower (first-view tests pass). |
| b2-P5 | 3 | fixed (earlier pass, checked) | Every step name is one of its page's plain words. A test keeps journeys.js and core/search.js the same. "your retirement" gives Will the money last? and "the yearly amount the law requires" gives Required withdrawals, both as Best match. |
| b2-P6 | 3 | fixed | A form whose button saves nothing ("See the answer", "Compare", "Work it out": `SAVES`) is not said on the next page. Sam: Quick answers and Big purchase planner give nothing. Family: House down payment gives nothing. |
| b2-P7 | 3 | fixed | An edit names its row or its box: "Mortgage payment: your change to $55 was not saved." Let it go then reads "Dropped. Mortgage payment stays as it was." Sam gets "Checking: your change to $77 on Update my balances was not saved." and "Monthly benefit at full retirement age: your change to $77 on Social Security was not saved." The box's name is read from the page that is still drawn as it leaves, so the kept typing record stays byte-for-byte as before (tests/place.test.mjs ha (a) invariance). |
| b2-P8 | 3 | fixed (earlier pass, checked) | Best matches holds only these: a title that is the word, a plain phrase that is the word, or a title that holds the word. "insurance" gives Life insurance needs alone. "print" and "read" give no Best matches. "owe" gives Debts first. |
| b2-P9 | 2 | fixed (earlier pass, checked) | While a word is typed, a Best match is not listed again under a topic, and the `also` copy is not drawn: "car loan" gives Debts once. |
| b2-P10 | 2 | fixed | The bills note reads "These are your bills. Tap one to change it.". It says "Tap one marked our guess to type yours." only when a bill in that fold carries the mark (`sayAt`, `SAY_GUESS`). Family at 320 px Largest gives the first sentence. |
| b2-P11 | 2 | fixed | Typing inside a form no longer sets off the red "tap again" warning. One tap on Next leaves, and the next page carries the amber line with its way back (family: Your debts opens with "Piano lessons ($90) on Your month was not added."). Boxes outside a form (Payoff, Social Security and the like) still warn, because nothing carries them. |
| b2-P12 | 2 | fixed | The row is "Aa Text size  A A A". Each "A" is drawn at the size it gives (--fs, --fs-md, --fs-lg), is 44x44, and is named Usual / Larger / Largest for a screen reader and on long press. It fits on one line, 51 px, at 390 px, and wraps to two lines at 320 px with Largest (shots/menu-390-after.png, menu-320L-after.png). |
| b2-P13 | 2 | fixed | The same on-screen rule covers this: Your retirement gives "Check the numbers behind this ↓" filled and Next outlined. This year's tax gives "Fix it in your paychecks" filled and "Still to do" outlined. Blank Emergency fund gives "Add your accounts" filled and Next outlined. |
| b2-P14 | 2 | partly | Fixed: "Dropped. Nothing was added." and a long name cut at a word with "…". Left: Debts under Debt on All pages and Help. On All pages it raised overview/pages' first-view count on the empty plan from 3970 to 3986, and that count may only go down. Help's list is built in modules/system/help/compute.js, and this brief allows no compute.js in the diff (the earlier pass had changed it; that change is taken out). The menu lists it. "Own and owe" is kept: "What you own and owe" raised Settings' count by 2 words and Help's by 1. If the lead allows those counts, the name is a one-line change in core/groups.js. |
| b2-P15 | 2 | left | The long name "The yearly amount the law requires" is also in modules/overview/guide/compute.js (Your plan's rows), and this brief allows no compute.js in the diff. The squeeze comes from base.css (the 3-line clamp at --fs-sm), which is not this track's. Proposal for the lead: rename the step "What you must take out" (22 letters) in journeys.js, guide/compute.js, core/search.js PLAIN and modules/overview/plan/README.md together. |
| b2-G1 | 3 | fixed | Same fix as b2-P2. Debts step: "Save plan" stays the filled button by design (`ownAction`), as it was before. |
| b2-G2 | 2 | fixed | The style is no longer added to document.head. It lives inside the menu row, and every rule sits under .nav-text. |
| b2-G3 | 2 | fixed (earlier pass, checked) | Two pages with one title are listed once ("emergency", "job"). |
| b2-G4 | 2 | fixed (earlier pass, checked) | "owe" gives Debts first. "insurance" gives Life insurance needs only. "pay" gives Income, Pay off debts, Salary and raises (Income's own word, not noise). "invest" gives no Best match, and the topic Investments comes first. |
| b2-G5 | 2 | fixed (measured) | s/f25b.mjs is the typed-in family from j2's walk, with real touch taps, timed from the tap to the changed row on screen. Income add: 822 ms before, 107 after. Income remove: 822 ms of empty screen before, 108 after. Expenses add: 844 before, 191 after. Expenses remove: the line never on screen before, 121 ms after. Net worth add: 113 before, 116 after. Net worth's own Delete is unchanged both ways (its notice sits above the list; the page is batch ua's). Logs: fx/f25-before.log, fx/f25-after.log. |
| b2-G6 | 1 | fixed | The README and the design log now give the strip's real heights: about 30 px alone, about 76 px with its links, and 126 px at 320 px Largest, where the links wrap. |

## Checks (worktree at the final head)
- node --test --test-concurrency=2 on 45 files: every test that imports core/app.js, core/place.js, core/shell-words.js, core/search.js, core/groups.js or the guide, plus tests/first-view*.test.mjs, tests/first-view/*.test.mjs, more, modules, wording*, static-host. Result: 1202 tests, 1189 pass, 0 fail, 12 todo (claude-a's lane wording slips). Log: fx/tests-final.log.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- No compute.js in `git diff --name-only 43cb4f0..HEAD`. tests/first-view.known.json and tests/golden are untouched.
- Look pass (s/look.mjs): 15 pages for the family and the blank plan at 390 px; 4 pages each in dark, at 320 px, at Largest (Ruth) and with amounts hidden. No page errors and no sideways scroll. Read: Emergency fund foot, All steps, the menu at 390 and at 320 Largest, Your debts at 320.
- All servers started on 9940, 9941 and 9949 were stopped. None is left running.

## Final commits (oldest first)
7365a01 0c59045 7d73f7c e1392b9 e8e9462 d840088 1435524 ff51bf5 0cda89f 14b075d

Note: two small CHANGELOG/test touch-ups that came out of the conflict resolution were amended into the last commit,
14b075d: the Debt line's wording and one blank line.
