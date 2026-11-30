# e3 fix round (claude-b), 2026-11-30

Worktree e3/wt on 6a1ff21. Scripts, walks and shots: e3/fix2/ (run.mjs, p8.mjs, g1.mjs, acct.json, shots1/2.json, shots/).
Every fix is folded into the commit it belongs to (fixup + autosquash). The commit messages, trailers and CHANGELOG lines are kept
(CHANGELOG lines corrected in place: the home goal, Remove with Undo, "Not adjusted for rising prices").

| id | verdict | what was done |
|---|---|---|
| e3-P1 (4) | fixed | Each row's form sits in a section named for its account ("Change Chase checking"), so core/place.js keeps typing per account. Walk: type 5100 in Chase, open Ally, back to Chase: 5,100 is there; note "Not saved yet: what you typed in "Change Chase checking""; leaving the page: "Chase checking: your change to $5,100 was not saved." Test: ue-e3-own "e3-P1". |
| e3-P2 (4) | fixed | goals/house compute takes `params.sale` (what the present home leaves, Your home's own sale.net); cash at hand = saved + sale; when-you-get-there and the needed monthly work from it; a house goal's home = what goal + sale buys, capped at what the pay supports. Without params.sale the answer is exactly as before, key for key (worked-balance invariance passes). Page: hero says the sale counted, never "your goal of $60,000 buys"; one cash card with "From selling your house / Still to save"; "Moving house" card and "figures count only your savings" gone; "How the sale is counted" holds sums + what keeping the home means. Family + goal: home about $574,000, $47,800 still to save, 5.9 years with $500 a month. Work it out at y=767 for an owner without a goal. Tests: ue-e3-home "j2-F28", "e3-P2". |
| e3-P3 (3) | for the lead | design-log.md entry now says it replaces the 2026-09-15 choice B with option A and why; OPTIONAL.md R9 row 10 to drop if A stays. |
| e3-P4 (3) | fixed | missingFor gates on cash accounts (Cash on hand's TIERS.now: checking, savings, cash); "bank accounts" when other accounts exist, link to Net worth's checking add form. Renovation names no cheapest way and does not gray pay-cash while cash is unknown. Test: ue-e3-home "e3-P4". |
| e3-P5 (3) / e3-G3 (2) | fixed | "Add them ›" is a 44 px row of its own (pu-way, rv-way, hm-way) on Big purchase, A home project, Your home. Census: no small targets. |
| e3-P6 (2) | fixed | Aim chips read "3 / 6 / 12 / Type my own" (one line, min-width 56 px): Save at y=897 family (old 903), 845 renter 320 dark. |
| e3-P7 (2) | fixed | Rent or buy's lead = difference of the two rounded parts. |
| e3-P8 (2) | fixed | The green line is itself the list's <li> (Net worth, What you own, Account detail), so the shell's kept-line puts it back where it stood; Account detail's "Balances by day" stays open while it holds one. Walk: Net worth @64 before and after Back; Account detail LI @400 both, no replayed bottom note. Test: ue-e3-own "e3-P8". |
| e3-P9 (2) | not changed (by design) | core/taps.js swallows a tap at the spot just tapped within SEE_MS = 800 ms when what is under it changed: that is the shell's guard against a double tap on Remove landing on Undo. Measured 0-700 ms swallowed, 1,500 ms works, exactly the guard's window. Shared core file, not this track's. |
| e3-P10 (2) | fixed | "House saved. Your net worth is now $139,300." (test household); not added when the line already says the net worth. Pinned words changed in net-worth module.test (silver bar, lake cabin). |
| e3-P11 (2) | fixed | Your home's job Remove: no pop-up; the green line with Undo stays. home module.test pinned asks changed to "no pop-up". |
| e3-P12 (2) | for the lead | design-log rules now read "today's dollars" means only prices taken out, and nothing else. |
| e3-P13 (1) | fixed in part | Row's "›" turns and a second tap shuts it; the line picture fills the tile (240x40, no 200 px cap); Price heads the ways card; Your home's "More on this" is links() questions; "Balances by day" is part() (a plain card when no day is saved, S7/S11 met, S11 test added); "Not adjusted for rising prices. Rounded." Left: Account detail picker "Name (type)" brackets: the stored page digest would need a words-back that cannot tell picker text from other " · " text. |
| e3-G1 (3) | not real | The critic's scripted `page.tap("text=Add it")` landed on a span "No home insurance on ..." (click target logged), so the form was never submitted. With a real tap on Add it: "Pick what kind of thing it is." under Kind, focus in Kind, nothing saved (fix2/shots/g1.png, fix2/g1.mjs). |
| e3-G2 (2) | accepted, for the lead | Net worth's page text stays out of the two stored digests (its compute digests stay in). No figures-only check added. |
| e3-G4 (2) | kept as decision, for the lead | One type-name list (Net worth's); noted in design-log for DESIGN_LOG. |
| e3-G5 (1) | left | Desktop-only wide table still says Edit; cheap wording, not worth the stored-digest churn. |
| e3-G6 (1) | fixed | With P13: a second tap shuts the row (test "e3-P13/G6"). |

## For the lead
- Get started: ask "Do you own your home now? Would you sell it to buy the next one?"; until then an owner is taken to sell.
- balance/statement (claude-a): its cushion should read balance/liquidity's runwayMonths and words.
- DESIGN_LOG: entries in e3/design-log.md (updated); OPTIONAL.md R9 row 10 if the Net worth rows stay option A.
- Intermediate commits: a few tests pinned in a later commit (ue-e3-home rent-vs-buy/home words) only pass from that commit on; the tip passes.

## Checks (tip)
- first-view*, first-view/*, more, modules, wording*, static-host + ue-e3-own, ue-e3-home + changed modules (net-worth, assets, accounts, liquidity, update, purchase, renovation, home, rent-vs-buy, rental, goals/house, overview/plan, life-needs): 893 tests, 881 pass, 0 fail, 12 todo (claude-a's lane).
- worked-balance-invariance, one-figure-invariance, golden-property(-goals), home-purchase, known-pages, loans-escrow, pages-followup-b, feedback-fixes, levers-leftover, ways-back, ui-form-guess, share-link, uc-c3-empty-pages, search, place: 39302 pass after the goals/house key fix (worked-balance re-run: 2 pass).
- npm run -s check: OK. node tools/leak-guard.mjs --worktree: OK. first-view.known.json not raised.

## Final commits (oldest first)
6de895f 0679bef 4878081 a78c54c ab15fee 5ac7f20 c226c83 c173426 3739c86 a5af730 67b3a8a cdc880d 7c2238e
