# e1 critic-guard: did anything move that should not have?

Verdict: nothing moved that should not have. No compute.js changed, tracked tree clean, all checks green. Four low-severity points, one of them a coverage gap.

## Verified
- Diff: 99 files, no compute.js, no registry, golden, known.json, docs/TEAM/WORKBOARD/FEEDBACK/DESIGN_LOG, AGENTS.md. None of the thirteen foreign folders touched. Only core change: additive ui.removeWithUndo in core/ui/dom.js.
- No hand-written details, no position:fixed, no new px sizes or #fff, no dynamic import() in app code, no model name; trailers on all 9 commits: Agent / Co-Authored-By: Claude / Claude-Session.
- Tests run in the worktree: all changed module tests + tests/ue-e1 (447/447 pass); 77 files that import changed views plus first-view (all shards), more, modules, static-host (1158 tests, 1157 pass, 1 skipped, 0 fail); wording (54 pass, 12 todo for the other builder's lane). npm run -s check: OK. leak-guard --worktree: OK. First-view counts unchanged (known.json untouched, shards pass).
- Pinned words changed in module tests are only the "asked first" to "at once" ones the brief intended.
- Shared-file diff: 25 untouched pages x 2 households x (390 light, 320 dark) = 100 old/new pairs, #content innerHTML identical in all, no overflow, no page error.
- Browser, real touch, 390 px, light and dark, ledger delete, categorize file-a-payee, policies, goals, holdings (with lots), contacts, inheritance, pensions, capital-gains sale, assumptions reset: 0 browser dialogs, plan changed, green line names the thing, Undo button 73x44, in view, plan deep-equal after Undo, "is back" line. Assumptions: only JSON key order differs. Settings: erase now "Erase the pretend plan" under "Start over", apart from Download; its confirm still fires (sandbox: "Erase the pretend plan from this phone? ..."); 44 px, no overflow at 320 dark.
- Pictures read: ledger-dark-removed, categorize-light-removed, settings-390 (scratch: crit-guard/shots).

## Findings
See the structured result (ids e1-G1 to e1-G4).
