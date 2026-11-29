# uc / c3 fix round (claude-b): critic-guard + critic-person findings

Worktree: uxb/uc/c3/wt, on 0ab3d75. Scripts and output: c3/fix/ (hs.mjs, nw.mjs, shoot2.mjs, s-*.txt, t*.log, shots/).
Every fix is folded into the commit it belongs to (git commit --fixup, rebase --autosquash). Where a file was changed again by
the last commit (forecast view, policies view, annuities view), its fixup was moved onto the last commit to avoid a conflict.
The two files that every item touches (CHANGELOG.md, tests/uc-c3-empty-pages.test.mjs) and the invariance digests are
in the last commit too. The final tree equals the pre-rebase tree (git diff empty).

## Per finding

| id | verdict | what was done |
|----|---------|---------------|
| c3-P1 / c3-G1 | fixed | Reproduced: samMidSetup summary "Plan health: 21 out of 100". plan-summary compute passes `health.notYet` ("spending", "parts", or "basics" for the page's own pre-score "No score yet"); the lead says "Plan health: no score yet (it needs what you spend)." and the section is "Plan health: no score yet" with one line; for "parts" the parts table stays without a total. ai/critic's fact sheet says "Plan health score: not worked out yet (...)" with no number. Annual review already did. Tests: uc-c3 "Plan summary and the AI helper's fact sheet", plan-summary ha (b) P1 (freelancer, on purpose), z2 invariance strips the new field. Invariance digests now cover Plan summary (tests/uc-c3-invariance.json rewritten from the 0ab3d75 copy; health and annual digests identical to the old file). |
| c3-P2 | fixed | Reproduced: Sam + rent "Needs work: 43" over Retirement and Protection "Not scored yet". notYet now counts every part reading "Not scored yet" except Goals; Protection waiting on Retirement counts; a part whose points wait on another part's ask (`askedIn`, ha2's one-ask rule) still does not (keeps ha2's 01-single-adult test true). Sam, Jordan and renterDebt at the end of the questions now read "No score yet" naming both parts; family, Pat and Lee, Ruth, retired couple keep their score. Test: uc-c3 "spending in the plan but Retirement and Protection both Not scored yet". |
| c3-P3 / c3-G2 | fixed | Reproduced (car policy refused). Third box worded per kind (`BENEFIT_ASK`), needed only for term/whole life, disability, care (`PAYS_NEEDED`, required attribute toggled with the kind, refusal via fieldError); other kinds save with a premium alone or nothing but the kind, as at 0ab3d75. Test: uc-c3 "Policies: the kind as chips...". |
| c3-P4 | fixed | Reproduced in code: `moreOpen: false` beat the switch. Kit gained `opts.moreHeld` (core/ui/dom.js; docs/CONVENTIONS.md): false = the page's own defaults do not count as held; switch and tap still open. Policies and Annuities pass `moreHeld: false` for a new item. Test: uc-c3 "'Show every box in forms' opens the folds" (draw with boxes on/off). |
| c3-P5 | fixed | Reproduced (Sam: "When are you paid?" with pay on file). `thinForecast` = no pay on a known day OR no bill (the app's own `tax` lines are not bills); a row only for what is missing, `thinLede` per case; pay + one bill = calm forecast. Freelancer still "Not enough to go on yet" (no bills; the tax lines alone made the old alarm). Tests: uc-c3 forecast block. |
| c3-P6 | fixed (3 of 4) | Stress tests and Goal seek draw `needsFirst` (purpose line + block); Financial independence: one sentence + "Add what you spend ›". Tests: NEED_PAGES now includes stress-tests and goal-seek; wording-verify l001 moved them to the block assertion (on purpose); fire test. LEFT: Will the money last? itself (retirement/projection) is track c1's page, being changed in parallel (uc/c1 fix in progress); its block stays as it is. |
| c3-P7 | fixed | After "No, none": quiet line "You said no tax was taken out." + "Change" (removes withheld/withheldTyped: the question again); the green line carries Undo (thisYear put back exactly), shown 10 s. Test: uc-c3 "after 'No, none' a quiet 'Change' and an Undo". |
| c3-P8 | fixed | Before any sale the "If you sold one more thing" calculator is the part "Try a sale first" (kind item, shut, saves nothing). New S11 test in capital-gains module test. |
| c3-P9 | fixed | Pensions hero one line, "Add pension" at ~710 px on 390x844 (shot fa-retirement_pensions.png); fold "Lump sum, survivor and raises (optional)". Test updated. |
| c3-P10 | fixed | Kind as chips: Life, Disability, Health, Home or renters, Car, Other (Other shows the full list, labelled "Other kinds"); the landlord line shows only for Home. Test. |
| c3-P11 | fixed | No "Premiums a year" tile while no premium; row says "Add what it costs" (or "paid by work"). Test. |
| c3-P12 | fixed (adapted) | Example card: price box + "Work it out" (no save-on-leave), the monthly box one tap away under "What you can save a month (optional)" (a second visible box broke the answer page's one-box budget, first-view S check); tile "An example home a month"; stale "figures below" line hidden while the example shows; when-line points at the fold. Tests: uc-c3 house blocks. |
| c3-P13 | fixed | WAITING = "Working out how far each change can go" (no dots, two lines at 390 px). "a few seconds" dropped rather than added to the lede: a lede that changes when the answer lands would move the page again. Test pins no dots. |
| c3-P14 | fixed | `firstLine(plan)`: "Your accounts are in. Now the funds inside them." with an investment account; Fees, Asset location, Rebalance (`firstStep`) and Glide path (`firstAct`) use it. Performance: not changed: it works from Net worth balances, not holdings, and its empty page already says "No investment accounts yet" with one "Add an investment account" (crit-person/s-all.txt). Tests: uc-c3 investments block (7 pages), glide-path and dividends module tests (on purpose). |
| c3-P15 | fixed | Highlighted row is a link; one thing left = "2 of 3 done" + button, no checklist; heading "This page needs 3 things first", then "1 of 3 done"; RMD lead "the plan needs its basics first"; Chance the money lasts and If history repeated itself got a purpose line. Tests: uc-c3 needs block, withdrawal-order hrefs, monte-carlo/historical/wording-verify pins (on purpose). |
| c3-P16 | fixed | Inside "The figures" the figures draw without their hero (`drawFull(holder, false)`). Test pins it. |
| c3-P17 | fixed | "Type last year's total tax ..." held while the question is asked. Test (no hint under the question). |
| c3-P18 | fixed except two links | "This year's limits" (kind item) on the gate; "Add your pay to see your room"; "The 7 parts" (kind item); Pensions uses "Add the people in your home ›"; the review is "Annual review pack" / "This review needs the basics first: ..." (one name, the page title); rental help only with a rental (wording test now draws a plan with a rental, on purpose). LEFT: projection's "Add people" and its "Type what you'll spend" landing are track c1's page. |
| c3-G3 | not a defect (noted) | The +9 words on allocation/dividends/tax-lots are the sentence item 8 asked for; noted in build notes; unchanged counts file. |
| c3-G4 | fixed | Forecast rows are the kit's `.steps` rows with `.chev`; no bare px. Test pins no `fontSize: "Npx"` in the view. |

## Tests whose pinned words changed on purpose
uc-c3-empty-pages (needs heading, Sam "2 of 3 done", limits row title, estimated text, forecast block, health notYet parts now
include protection and finished Sam has no score, review gate words, investments line, pensions words, goal seek WAITING,
house block); withdrawal-order empty hrefs (row 1 a link); monte-carlo and historical first words; wording-verify l001
(Goal seek / Stress tests now the block); plan-summary ha (b) P1 (freelancer has no table) and z2 invariance (strips notYet);
dividends and glide-path first-step labels; wording.test capital-gains sentence drawn with a rental.
tests/first-view.known.json: not changed (no count rose above it; the first-view suite passes).

## Checks (final tree)
- node --test tests/first-view/1-6, modules, more, static-host, wording*, + uc-c3, health-score, limits, house, capital-gains: 577 pass, 0 fail (TODO lines are claude-a's lane).
- Module tests of every touched/importing module (policies, annuities, pensions, house, fees, asset-location, rebalance, glide-path, dividends, allocation, tax-lots, holdings, capital-gains, estimated, withholding, fire, stress-tests, goal-seek, monte-carlo, historical, rmd, withdrawal-order, withdrawal-strategy, cash-flow, buckets, roth-conversions, early-access, sequence-risk, projection, advisor-plan, health-score, plan-summary, annual-review, critic, wording-left, one-answer(-invariance), ui-form-guess, place): all pass.
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK.
- Phone look (port 9720, stopped): empty / samMidSetup / retiredCouple / family / sam / freelancer at 390; samMidSetup at 320 dark. Shots in c3/fix/shots.

## Final commits (oldest first)
ce49ed0 a54a89d 6dbfeef 8228724 b1a3d09 fd854bb c65b88e 39fb9e7 b5d81eb d9a9369 9b5ec6e 7f072fa 2ceabcb 593f1c9
