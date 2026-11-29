# ub/b2 recheck (skeptic), head 14b075d on 43cb4f0

Scripts, logs, shots: uxb/ub/b2/recheck/ (cp/ = scripts, *.log). Worktree left clean. My servers (9940, 9941) stopped.

## Checks
- node --test on the named files (ub-b2-shell, place, search, search-words, router-replace, more, modules, wording*, static-host, first-view/*, guide): 609 tests, 597 pass, 0 fail, 12 todo (tests.log).
- node --test on all 35 files importing core/app, place, shell-words, search, groups or the guide, plus first-view*: 965 tests, 952 pass, 0 fail, 1 skipped, 12 todo (tests2.log).
- npm run -s check: OK. leak-guard --worktree: OK. first-view.known.json and tests/golden untouched. No compute.js in the diff.

## Findings
Closed: P1 (function), P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12, P13, G1, G5 (not re-measured; trusted their log), G6.
Open: P14 (partly, sev 2), P15 (sev 2), G2 (sev 1), G3 (sev 2, partly), G4 (closed in substance; "pay" still lists Income before Paycheck, sev 1).

- P1 closed at the function: all 54 real estimators have page as a function; movedWords with the merged registry names credit card payment, mortgage payment, retirement savings, rent, 401(k) (moved3.log, run in the browser). New problem N1 below: end to end the sentence still never shows in the Debts flow.
- P2 closed: family/sam/renterDebt Emergency fund foot: "Next: Life insurance for your family" filled (forms.log). Family Your debts: Next outlined, and "Save plan" is the page's own filled button at the top of that screen (same as old).
- P3 closed: blank plan strip has no "Add it" link; the foot's Add it is the only copy. Strip 76 px (with "Done? Go to Next" 44 px) or 30 px.
- P4 closed: All steps reads "2 Your month ... 8 This year's tax" (the next step also shows its long line as a subtitle).
- P5 closed: "your retirement", "where to take money from", "the yearly amount the law requires", "what would help", "life insurance for your family" each give the step's page as the Best match.
- P6/P7 closed: Sam Quick answers, Big purchase planner, family House down payment say nothing. Edits: "Mortgage payment: your change to $55 was not saved." then "Dropped. Mortgage payment stays as it was."; "Checking: your change to $77 on Update my balances ...".
- P8 closed: insurance gives Life insurance needs alone; print and read give no Best matches; tax gives five pages whose title holds "tax".
- P9 closed for the Best block (car loan gives Debts once). See G3.
- P10 closed: 320 px Largest, family: "These are your bills. Tap one to change it."
- P11 closed: one tap on Next leaves; amber line with two outlined buttons; Back restores the typing and Add works.
- P12 closed: one row, 51 px, three 44x44 buttons drawn 15/17/20 px, kept over reload. shots menu390-after.png.
- P13 closed: Your retirement, This year's tax, blank plan: Next outlined whenever the page's own filled button is on the same screen.
- P14 open (sev 2): Debts is in the Debt topic of the menu but not in All pages' or Help's Debt lists (misc.log, misc2.log). Declared left by the builder because of the first-view count. Cut name now ends with an ellipsis, "Dropped. Nothing was added." done.
- P15 open (sev 2): Ruth 320 px Largest, "The yearly amount the law requires": 3 lines, 57 px in a 56 px bar (bar.log). Declared left.
- G2 (sev 1): the text rule is no longer in document.head, but a <style> still sits inside the menu and its first rule `.nav-look:has(+ .nav-text)` is outside .nav-text. Core shell, not a module; low.
- G3 (sev 2): Best matches lists each title once, but "emergency" and "job" still show two rows named "Emergency fund" (balance/liquidity and goals/emergency-fund), one in Best matches, one in By topic, or both in By topic.
- G5: not re-measured here.

## New problems
- N1 (sev 2): the moved-guess sentence is wired (core/app.js uses store.takeSettled), but in the real flow it never fires. Debts: sam/st29 add Store card, change its rate 29.9 to 9.9 to 24: our guess for its payment moves $70 to $40 to $60 (plan ledger), yet the green line is only "Saved Store card. The payment is our guess for now..." (moved-live.log). A debug copy showed `moved` is [] at render (settle's `changed` is empty because the page rewrites that guess itself), and Expenses/Income adds also give []. The CHANGELOG/CONVENTIONS promise is true only for a guess the settle refreshes on the page being saved, which I could not trigger. Either make the Debts rate change report its payment guess move, or say in the docs that it covers only refreshed guesses.
- N2 (sev 1): "pay" lists Income before Paycheck in Best matches.

readyToLand: true (nothing of severity 3 or more open; every check passed).
