# ub-b4 fix round: the Dashboard (claude-b)

Worktree `uxb/ub/b4/wt`, rebuilt on 43cb4f0. Each fix is folded into the commit it belongs to (the commits were rebuilt one by
one: each original commit's own files plus every fix of that commit and the ones before it; the final tree is byte for byte
the tree of the fixups stacked on 76398b1, and every one of the eight commits passes the Dashboard tests on its own). Messages,
CHANGELOG lines and the last three lines (Agent / Co-Authored-By / Claude-Session) are kept. Scripts and outputs:
`uxb/ub/b4/fix/` (rebuild.sh, the edit scripts, probe.mjs, rows.mjs, look.mjs, look.out, t-*.out); screenshots:
`uxb/ub/b4/shots/fix/`.

## Final commits (oldest first)
9dff5e6 a phone is told its plan stays on this device (+P4)
0f9c53d one start on a new phone, no second walk (+P13, P14)
4c70bc8 one decision when the spending is missing (+P1, P5, P6, P12, G2)
1f49816 rows read on every phone (+P15)
5f0eb66 the left-over row says only what it is after (+G1)
ef20a3d tiles say empty figures in words (+P7, P9 emergency row)
c08dec7 tests: the guesses page's Dashboard check (re-pinned to "What you spend is missing.")
710d439 the retirement answer names its age; You own mostly our guess (+P2, P3, P8, P9 You own, P11)

## Per finding
- b4-G1 (3) fixed. modules/overview/setup/module.test.mjs no longer pins `yearWords` in the Dashboard view (only ./view.js);
  the setup module test passes (201/201).
- b4-P1 (3) fixed. "Type what you spend ›" goes to `back("spend")`: `#/overview/setup/spend?back=done` (or the questions picked
  up where they stopped). Browser: Sam half-way lands on the one box "Your best guess for a normal month"; phone Back returns to
  the Dashboard. Test pins the href.
- b4-P2 (3) fixed. "(our guess)" only while no working adult typed an age, none answered Get started's ages question
  (`guide.setup.ss[person]`) and Assumptions holds 65. Pat and Lee now read "The money lasts if you both stop at 65"; the same
  plan with the question unanswered keeps "(our guess)". Tests in tests/ub-b4-dashboard.test.mjs item 7.
- b4-P3 (3) fixed. `withRetireAge` also prefixes "Check the numbers first" / "Small changes help": Morgan "If you stop at 65:
  check the numbers first" beside "Short at 65", Robin "If you stop at 67: small changes help", Dana and Lee "If you both stop
  at 65: small changes help". L12 test re-pinned on purpose (modules/overview/dashboard/module.test.mjs).
- b4-P4 (3) fixed. `privacyWords(store.backend())`: connected, "It is kept on your own computer; nothing goes to the cloud."
  (seen in the browser under the "Saved on your computer" pill); otherwise "It stays on this device; ...". Test draws both.
- b4-P5 (3) fixed. With the decision, the card is: headline, typical-figure line, filled, outlined, then the other rows
  (Jo: "Retirement ... Add", "Your balances ... Update" now under the buttons, at 390 and 320). Test checks the order.
- b4-P6 (2) fixed. The head is always "What you spend is missing." (no count). Guesses test re-pinned on purpose.
- b4-P7 (2) fixed. A word value ("Nothing", "None yet") gets the existing `long` class: 20 px, the size a six-figure amount
  takes, never larger than the money beside it; both words one size. Test checks the class.
- b4-P8 (2) fixed. "Mostly your car: our guess, $11,000" (2 lines at 390, 1 at 320; was 3); a non-car/home name over 14
  letters falls back to "Mostly our guesses"; Net worth says "Mostly our guesses" when You own says "Mostly".
- b4-P9 (2) fixed. You own: "None of it in cash or easy to sell" (debt plan, Jordan); nothing owned: "Nothing". Emergency fund
  with no cash: "None yet" (Jordan), not "0 months".
- b4-P10 (2) left. The retired couple's "Is something missing?" card on a finished plan is outside the brief's eight items
  (the brief is the half-way case, p1-05); it is the guesses card's behaviour on Our guesses and Expenses too. Doing it means
  a second decision shape with its own writer ("That's everything") and wider tests: proposed for a later round.
- b4-P11 (1) fixed. "65 (our guess)" with no-break spaces.
- b4-P12 (1) fixed. Amounts hidden: "Use the typical figure for now" (browser: samMid ?look=hide).
- b4-P13 (2) fixed. The Dashboard's link is `#/overview/setup/you?from=home`; question 1's in-page Back returns to the
  Dashboard (setup view.js: history back, else go to the Dashboard); opened any other way it still goes to Get started.
  "Rough numbers are fine. Stop any time." under the preview. Browser: q1 -> "‹ Back" -> #/overview/dashboard. Test added.
- b4-P14 (1) fixed. `text-wrap: balance` on the filled buttons (hero and where-you-stand): the family at Largest reads
  "Continue your / plan: Your month ›".
- b4-P15 (1) fixed. Row title in its own `.db-t` span with `flex: 1 1 0` under 520 px: at Largest the figure stays on the
  first line ("Left over each month  $3,884 ›").
- b4-P16 (1) left. Net worth's own tiles (balance/net-worth) are another page; changing its words widens the brief. Note for
  the lead: bring its "is cash or easy to sell" / "loans, cards, mortgage" / "$0 Invested for later" to the Dashboard's words.
- b4-G2 (1) fixed. "Use $X for now" also writes `guide.fillSkipped = { at, choice: "used" }`, as "Use these guesses" did
  (the decision shows only when the spending is the card's one item). Test checks it.

## Checks (all on 710d439)
- Changed modules and importers: dashboard, setup, guesses, start, ai/explain, guide module tests + tests/ub-b4-*: 433 pass,
  0 fail. demo, guess-ranking, left2-fix1, month-agree-invariance, wording-left, wording-review, followups-leftover2,
  health-growth-invariance, live-check, one-answer(-invariance), place, router-replace, router-safari, search, ui-form-guess,
  user-view, ways-back, followups-path, guess-likely: 337 pass, 0 fail, 1 skipped (esbuild not installed).
- first-view 1-6, modules, more, static-host, wording*: 435 pass, 0 fail, 12 todo (claude-a's lane).
- Invariance: tests/ub-b4-dashboard-invariance.test.mjs (Dashboard compute, homeNext, firstStep, retirement row figures over 52
  plans vs 43cb4f0) passes unchanged: no figure moved.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- first-view known counts unchanged (dashboard plan 150/10). The empty Dashboard gains the 7-word reassurance line (78 -> 85
  words; it has no known entry and stays under the default limit).
- Browser (port 9962, stopped): new phone 390 and 320 dark, Sam half-way (plus Type, Back, Use; plus ?look=hide), Jo 390/320,
  Pat and Lee, Morgan, Ruth, Jordan, Riley 390 and 320 dark, the family at Largest, renter with debt, Sam, and the app connected
  to the PC: no sideways scroll, one filled button each, no page errors.
