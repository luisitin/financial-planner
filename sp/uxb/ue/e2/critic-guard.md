# Critic (guard) report, track ue/e2, worktree head bf508e4

Verified clean:
- Only compute.js change: recurring/compute.js adds the pure function billsOf (compute() untouched). No core/, index.html, registry.js change. No other builder's folder touched. 21 commits end with Agent / Co-Authored-By / Claude-Session; no model name.
- Tests (node --test, concurrency 2): 10 changed modules + categories + ai/explain: 441 tests, 0 fail (2 pre-existing TODOs). first-view*, more, modules, wording*, static-host, ue-e2-*, uc-c3-empty-pages, ud-d1-invariance, left-out: 518 tests, 0 fail, 12 todo. npm run -s check: OK. leak-guard --worktree: OK.
- First-view (qa/first-view-node.mjs cashflow, base vs new): no count rose. known.json only went down. Words behind shut sections rose (paycheck 412->741, forecast 228->342, budget-percent 298->338): moved behind folds, not counted.
- Browser (new app, 6 households incl. empty, 320 px dark): no horizontal overflow, no page errors, no fixed element but the shell NAV, one filled button per page (Forecast and Sharing costs show chips only).
- Opening/closing every part on Paycheck, Spending, Bills, Budget (50/30/20), Budget: plan unchanged.
- Use all N on Budget: 16 envelopes, green line, Undo returns 0; data-taps="repeat" on every Use it; two quick taps both land.
- Not regular (Bills), Not a must-pay bill (50/30/20), Remove (Sharing costs): act at once, no dialog, green line names it, Undo restores the data.
- Pre-existing shared-file effects: none (no shared file changed), so no pair comparison beyond the ten pages was needed.

Not run: tests/ud-d3-invariance (known), full npm test.
