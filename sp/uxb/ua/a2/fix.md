# ua/a2 fix round (claude-b), 2026-11-27

Worktree a2/wt, rebased on 43cb4f0. Scripts and outputs: a2/fix/ (lib.mjs, probe-print.mjs, pdf.mjs, p7*.mjs, p11.mjs,
shots.mjs, fv-base.json / fv-wt.json, tests.out); pictures and PDFs in a2/fix/shots/. Servers on 9921/9922, stopped by pid.

| id | sev | result | what |
|----|-----|--------|------|
| a2-P1 | 4 | fixed | Reproduced (record on file, typed box ignored silently). While a record is on file the amount box's help says "Not counted now: the plan works it out from your earnings record ($X a month at 67). To use this amount instead, clear the record under "More details (optional)" and tap Save." No arithmetic change. Test "ua a2 fix" in social-security. |
| a2-P2 | 3 | fixed | Reproduced: the nested :has() dropped the rule; 33 pages printed an empty "More on this". Each print rule with :has() now stands alone with one level; a button-only row, a title + button-row card, a button-row-only card and a p+chips-only card are hidden. Also found and fixed while reproducing: `button` was hidden wholesale, so rows that ARE buttons (Beneficiary audit accounts, Documents checklist) printed empty; now only buttons holding just words are hidden. Browser sweep (165 pages, family, print media after beforeprint): title-only cards 0 on the pages named, no heading 0. Test: no :has() inside :has(), one selector per :has() print rule. |
| a2-P3 | 3 | fixed | break-inside: avoid removed from .card (kept for .stat, .notice, .action, .grid, tr, list rows; headings/summary break-after: avoid). page.pdf Letter, family, beforeprint: Social Security 4/4 (old/new), Will the money last? 6/6, Rent vs buy 3/3, Net worth 2/2, Beneficiaries 2/1, Documents 2/2, Plan summary 4/4, Retirement report 3/3. |
| a2-P4 | 3 | fixed | The shell sets #content data-print-title = "Net worth · November 27, 2026" (core/format.js printTitle); print draws it as #content::before, not over a report's own sheet. Sweep: 0 pages without a heading on paper. |
| a2-P5 | 3 | fixed | Nothing typed, nothing pasted, nothing on file, no optional box: Save writes nothing and says under the button "Type the monthly amount first, or paste your earnings record under "More details (optional)"." Kit: shown under the button, no green "saved". |
| a2-P6 | 2 | fixed | niceTicks never steps under 1 (minStep option); a series all at 0 labels only "0" (scales()). Sam's Tax each year: one "0". tests/charts.test.mjs. |
| a2-P7 | 2 | fixed | Reproduced at 320 px Largest text (heading 38 px under a 56 px bar, both apps). bringTo (core/ui/dom.js) now reveals the span from the form's title (formHead: own heading, else the nearest h2/h3/summary before the form inside its card or fold) to the box when both fit; heading now at 64 px. Test in tests/ui-kit-helpers.test.mjs. At 320 usual text the kit's tap in this flow is flaky in both apps (taps miss); a direct run (p7b) shows the title at 64 px. |
| a2-P8 | 2 | fixed | One filled button "Type the last 12 months" in the side income's card (filled on the first such card only) opens the row, scrolls to it and focuses the first box; it hides while the row is open (then "Save the months" is the one filled button). The hero's repeat sentence is gone; the card keeps one sentence with the bank hint. Filled on first view: 1. |
| a2-P9 | 2 | fixed | earnerNames(): an unnamed adult after the first is "Person 2" (label over the pick and status); status names the jobs that are not average ("Bo: uneven"), counts only when that is over 20 characters (R25 kept). |
| a2-P10 | 2 | fixed | No adults: hero lede "What Social Security will pay each adult in your home, and from what age.", no small line; the card's filled "Add the people in your home ›" is the one step. |
| a2-P11 | 1 | fixed | .doc td a, .doc th a padding-bottom 23 px: RESOURCES 51 links, 0 under 44 px at 320 and 390; no link's words lose their link. |
| a2-P12 | 2 | fixed (mostly) | Words leading into chips (p + .chips, p + div > .chips) and a card of only such words and chips do not print; .records[aria-busy=true] (the gray bars) do not print. Left: Glossary's "Where you meet it in the app:" over a row of page buttons still prints with nothing after it (a broader selector hid a hero's lede; not worth the risk); "Goals with a date" was not seen in my sweep's checks. |
| a2-P13 | 1 | fixed | Of the steps giving 3-5 labels, the best-filling (ties 4, 5, 3); a sixth label only when five leave more than a quarter empty. Rent vs buy 0..2.5M (82% used, was 69%); Human capital 0..4M (unchanged, 79%: no round step does better within six). |
| a2-G1 | 1 | fixed / note | taxes/projection renterDebt now 300 words (base 301). Three pages rise by 1 word from a sixth axis label: balance/projection renterDebt 255->256, career/salary family 444->445 (known.json budget 450), overview/timeline renterDebt 471->472. Kept: the chart fills its height (P13); known.json not raised. system/docs reads 3->17 words for three households in the base run only: the base run caught its page still loading (empty household 17 in both), not a change. |
| a2-G2 | 2 | fixed | See P3: Will the money last? 6 sheets old and new, measured with beforeprint dispatched. |
| a2-G3 | 1 | not needed | Critic says none needed; unchanged. |
| a2-G4 | 1 | not needed | "N we guessed" kept (reason in design-log: 21 characters and +2 words for "N boxes use our guess"). |
| a2-G5 | 1 | fixed | See P7: item 4 now changes what the person sees. |
| a2-G6 | 1 | fixed | See P13. |

## Checks
- node --test --test-concurrency=2 (first-view*, first-view/*, more, modules, wording*, static-host, base-css, charts, ui-kit-helpers,
  ui-form-guess, ua-a2-invariance, levers*, look, and the tests of the 18 modules that draw lineChart or changed, incl. system/docs,
  balance/net-worth): 1092 tests, 1080 pass, 0 fail, 12 todo (claude-a's lane). After the rebase: the changed-file tests 102/102.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- qa/first-view-node.mjs base vs new (fix/fv-base.json, fix/fv-wt.json): see G1; side-income family 297->239 (filled 1),
  social-security family 257->223, blank 88->33.
- Phone screens read: side income 390/320 and after the tap, Social Security (no SS, empty Save, blank), Human capital 320,
  Rent vs buy chart, Net worth 320 Largest after Add account, print PDFs of Net worth, Beneficiaries, Will the money last?.

## Commits (oldest first)
33a3033 dd383ee 8fbe877 679ce14 0b87cb8 96ae3d7 b4885f3 161d13a 9cb3d25 47016fb 19bd615
Fixes folded with --fixup + autosquash; the CHANGELOG lines and messages of 33a3033, dd383ee, 0b87cb8, 96ae3d7, b4885f3, 9cb3d25
were then rewritten in place (plumbing, a2/fix/rw/rewrite.py: each commit's own line, trailers kept).

## For the lead (docs/DESIGN_LOG.md): a2/design-log.md is updated (print, links + form title, round steps, side income,
Social Security, and a new entry "Whose job is uneven").
