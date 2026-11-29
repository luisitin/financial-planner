# Track b3 fix round (claude-b, 2026-11-29)

Worktree: $SP/uxb/ub/b3/wt on 43cb4f0.
Evidence: $SP/uxb/ub/b3/fix/ (probe.mjs,
dump.mjs, nodeplan.mjs, shots/*.png and *.txt, t-*.txt test output).

Every finding was reproduced first (fix/probe.mjs on partnersUneven / partnersUnnamed / partnersKid, fix/nodeplan.mjs on 52
households, the critics' screens) before it was changed.

| id | verdict | what was done |
|---|---|---|
| b3-P1 (5) | fixed | `withholding/compute.js` `splitStatus(fed)`: partners with every pay named are two Single returns that settle apart (IRC 31(a)), so byReturn, separateBusiness and the safe amount run on them (Single lines: Pub. 505 2026 110% line $150,000; Topic 560 $200,000). Federal estimate, Withholding check, Quick answers, Estimated payments, Needs attention, Tax report and Your plan now say "Kim would get about $2,592 back; Dee would owe about $2,592 in April". Pay naming neither: no April figure anywhere, "Say whose pay is whose" button; Needs attention raises no $10,110 bill. Tests: tests/ub-b3-plan.test.mjs "item 1, every page" (hand-worked). |
| b3-G1 (4) | fixed | same change as P1 (Withholding, Estimated, Tax report). |
| b3-P2 (3) | fixed | Federal estimate leads with each one's April, then "Kim: about $5,260 of federal tax for 2026; Kim's paychecks take out about $7,852. Dee: ... You each file your own return, so one's refund cannot pay the other's bill."; button "Fix it in your paychecks" / "Check each paycheck". |
| b3-P3 (3) | fixed | Unnamed pay: one sentence and one filled "Say whose pay is whose ›" to Income (Federal, Withholding, Estimated); the Your plan tax row opens #/cashflow/income?from=plan; "Not counted yet" row: "Say whose pay is whose: until then your tax is worked out as one return, so the left-over reads low" (href with from=plan). The notice no longer repeats the instruction. |
| b3-P4 (3) | fixed on Your plan; left elsewhere | Your plan rounds a guessed left-over to $10 as the Dashboard ("$600 a month"), the value carries no "About", the sentence is "Even if you spend a good deal more than we guessed, some is still left.", and the "Type what you really spend" move no longer says "is not known yet". Left: the Dashboard row, Get started's done page and Next best action still grey/hold it back: those are overview/dashboard (b4), setup/view.js (b1) and next-best-action words; proposal for the lead below. |
| b3-P5 (3) | fixed | `stopWords(plan, today)` names only adults still to stop (pay in their name, younger than the stop age, not retired): retired couple "The money lasts", widow no age, one of two still working is named. Test "item 10 (fix round)". |
| b3-P6 (3), b3-G3 (3) | fixed | One wording: "The money only just lasts if you both stop at 65", "Runs out at 67 (you stop at 65)", "Runs out the year you stop, at 65". |
| b3-P7 (3) | fixed | `moveHelp` in plan/compute.js writes one line per move: both people's withdrawals ("Al: at least $16,260. Bea: at least $16,260. Both by December 31."), both shortfalls, match "If they do, put in enough to get every dollar of it.", Jordan "could be up to about $338,000 short". |
| b3-P8 (3) | fixed | No move and nothing waiting but an amber/red row: "Look at this first." + that row ("This year's tax: About $1,655 left to pay in estimates for 2026: $1,241 of it is past due."). |
| b3-P9 (3) | fixed | Partners' folds: "Your own returns, $110,000 of income between you", "Taxable income, both returns", standard deduction "between your two returns: each of you has your own", "How this is worked out": "You each file your own return. Here is each one; the walk below adds the two up, for your household budget only." and "From income to tax, the two returns added up". |
| b3-G2 (3) | fixed in my files; left: filing-status | Brackets, Tax report, Withholding, Estimated, Quick, Needs attention say "You each file your own return" for partners. taxes/filing-status (other builder) still offers "Married filing jointly" to unmarried partners: for the lead. |
| b3-P10 (2) | fixed | "(our guess)" beside a title only when the sentence does not say it; an untyped stop age reads "the usual age". |
| b3-P11 (2) | fixed | "the 3 with dates need about $1,664 more a month between them, and the $3,884 you have left covers it (Goals shows each one's amount)": the Dashboard's figure, no "behind". |
| b3-P12 (2) | fixed | Lede with gaps: "What we can work out so far is below; the next steps fill in the rest." |
| b3-P13 (2) | fixed | With a filled button above, the waiting card says "... The button above is the next step." and adds no second button. |
| b3-P14 (2) | fixed | Money in it, nothing going in: "nothing going in each month yet"; "not started" only with nothing saved. |
| b3-P15 (2) | fixed | A group of one row has no heading (card has aria-label). |
| b3-P16 (2) | half fixed | Moves with an amount come before guides (typing our pay guess stays first). Left: the sum (pay, less tax, bills, saving) on the page "Your month" opens (cashflow/expenses or Next best action) and the Dashboard's "$58,000 a year" line: not my files (proposal below). |
| b3-P17 (2) | fixed | household/people warning skipped when an adult's relation is "partner"; Needs attention no longer counts it. |
| b3-P18 (1) | partly fixed | Sentence padding 20 px; "not looked over yet" / "looked over". Left: a heading role on the more.js part title and status wrapping at 320 px Largest are core/ui/more.js (shared). |
| b3-G4 (2) | fixed | tests/ub-b3-digest.mjs now digests every row's figure (strings too) and the April pages (withholding taxAnswer, estimated, quick, alerts tax/people, reports/tax, people warnings); tests/ub-b3-plan.json regenerated from the 43cb4f0 copy (/uxb/ua/base) with that digest: 52 households, 0 differences. Partner households have hand-worked tests on every April page. |
| b3-G5 (1) | left | The brief forbids a model name in any commit message; the session's attribution line names one. Kept the existing generic "Co-Authored-By: Claude <noreply@anthropic.com>" and the Claude-Session line; the lead can reword at landing. |

## Tests whose pinned words changed on purpose
- tests/ub-b3-plan.test.mjs: item 1 partners lines (each one's own April), partnersAnswer words, item 4 ("nothing going in each
  month yet"), item 5 (tag rule), items 7/9 and 8 (guessed figure to $10, new sentence), item 10 (coverWords for several,
  "the usual age").
- modules/overview/plan/module.test.mjs F3: Your plan's three moves are Get started's, amounts first (was: the first three in
  Get started's order).
- modules/overview/setup/module.test.mjs: the "couple" row label.

## For the lead (not my files)
- overview/dashboard, setup/view.js (done tile), next-best-action: read Your plan's rule for a left-over that holds across our
  guesses (plan/compute.js month row: `spareRange(plan, today, true)` not crossing and low > $5) so the Dashboard shows
  "$600 a month" green with "Even if you spend a good deal more than we guessed, some is still left." instead of "Depends on
  your spending". Move the test into setup standing() as `spareHolds` when b1/b4 can take it.
- The page "Your month" opens (cashflow/expenses) has no sum a person can follow; the Dashboard still pairs the left-over with
  "About $58,000 a year builds up": proposal "Pay $X, less tax $Y, less bills $Z, less saving $W = $3,884 left" on Next best
  action, and drop the yearly build-up line from the Dashboard row.
- taxes/filing-status offers "Married filing jointly" to two unmarried partners.
- Not counted for partners (README): head of household for the partner with a child.

## Final commits (oldest first, on 43cb4f0; local, unpushed)
- 64f3e3f Two partners who are not married get two tax returns, not one
- 2bc21f8 What to do next says the act, not a plan already saved
- ef37c4d Your plan: what to do next first, rows that read on a phone
- 5ab4c97 Your plan says what the gaps wait for instead of "Nothing urgent"
- ba4a4eb A goal nobody pays into is "not started", never "on track"
- c2cf212 Your plan's dots match the Dashboard, with "(our guess)" beside them
- 6f924c8 Your month on Your plan: one figure, one rounding, an answer on our guesses
- 0b60bea Your plan says the move for goals and the age for retirement
- a2d5a8b The retirement-match step asks in plain words
- 6338b3c Your plan's tests follow its new words and order

## Checks (final tree)
- 59 module tests (every changed module and every module importing a changed file), concurrency 2: exit 0, no failures.
- 64 tests/*.test.mjs (importers, first-view*, first-view/*, more, modules, wording*, static-host): first run 4 failures
  (first-view words 234 > 230 on Your plan; one-answer tight regex and retired couple age; "left-over" spelling), all fixed;
  rerun of those files plus plan/setup/ub-b3: 454 pass, 0 fail (claude-a's TODO wording rows only); final spot run 366 pass, 0 fail.
- Your plan first view: 229 words (known 230; not raised).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Phone looks (fix/shots, fix/shots-final): Your plan alex, retiredCouple, samMidSetup, partnersKid, family 320 Largest,
  partnersUneven 320 dark; Federal estimate, Withholding check, Quick answers, Estimated payments, Tax report, Needs attention
  for partnersUneven and partnersUnnamed: no sideways scroll, one filled button each, no page errors.
