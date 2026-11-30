# Guard report, uf f1 (commits 91b198f..6a21839 on b6bfb65)

Verdict: nothing that should not have moved moved in money or data. No compute.js, no registry.js, none of the thirteen locked folders, no golden file, no docs the lead owns in the diff. One shared rule (the pill on a row's first line) reaches about twenty pages the brief did not name and reads worse on some of them.

Checked and clean
- Diff: core/app.js (1 line), core/ui/base.css, core/ui/dom.js, overview/alerts, system/audit, system/backups views, tests, CHANGELOG, docs/CONVENTIONS.md, tests/first-view.known.json (one entry removed). No compute.js.
- Tests (named files, 579 run, 0 failed; the 12 "todo" are the existing claude-a lane items): first-view*, first-view/*, more, modules, wording*, static-host, uf-f1-*, ui-undo, ui-checks, ue-e1/e2, uc-c1, retirement/cash-flow and withdrawal-order, backups, audit, alerts, ui-form*: all green. npm run -s check: OK. leak-guard --worktree: OK.
- first-view-node before/after for alerts, audit, backups: counts only fall (audit 95 to 84 words, backups 122 to 82); none rise.
- Census already ignores chips (qa/first-view-lib.mjs line 237), so no census change was needed.
- 74 old/new page pairs (27 pages, family and retiredCouple, plus 320, dark, Largest, amounts hidden for five): no sideways scroll in any, no page error, no new short button, no fixed bottom bar, no new accent-filled first-screen item. Filled count only fell where a chosen chip had counted (Life, October, +$10,000).
- Chosen chip contrast: 5.82 light, 7.83 dark, 44 px tall, no overflow at 320 or Largest.
- Tick boxes: on 8 pages (credit score, policies, gifting, assets, pensions, annuities, benefits) the box and words are on one row, row height at least 44, tapping the words toggles the box.
- No dynamic import() in app code (only in tests), no model name, commit trailers end with Co-Authored-By and Claude-Session lines, sizes are in tokens, no new global CSS in a module (alerts lost its own rules).

Findings
f1-G1 (2): the new "one pill on the title's first line, at the right" rule is global (.page-list .t:has(> .pill)). It reaches about twenty pages besides Needs attention (Goals, Debts, Income, Budget, Ledger, People, Holdings, Policies and others). On Debts "Visa card ... [expensive] $6,400" the pill is pushed to the far right, away from its name and next to the amount; on Goals it sits next to "Edit". Needs attention is better; Debts and Goals read slightly worse and the pill can be mistaken for part of the amount. Evidence: comp/balance_liabilities__family__390_p.png and goals_goals__family__390_p.png. Fix: scope the rule to Needs attention (a class) or keep the pill after the name (margin-left 8px) elsewhere.
f1-G2 (1): estate/legacy still draws its tick box ("The home is part of what ...") in a plain label.field, not field-tick, so it is the one tick box seen that does not follow the new row. It is not built with ui.form, so out of the brief; list for the lead.
f1-G3 (1): scope grew beyond items 1 to 5 (short intro with More, guess-line hidden, removal line per visit with a core/app.js change). Commit messages say so. The removal-line change was not driven in a browser by me (no Remove flow found on Contacts); its test passes. Lead should land it knowing it is a shell change.
f1-G4 (1): page heights moved by 4 to 22 css px on about 45 of 74 pairs (spacing rules), as intended; nothing else differed in the screenshots I read (alerts, backups, policies, federal, withdrawal order, settings dark, plan, rules, dashboard).
