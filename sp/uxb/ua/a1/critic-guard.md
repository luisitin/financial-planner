# a1 critic (guard) report
Verified: no compute.js, core/format.js, core/look.js, core/app.js, index.html, base.css changed; only new shared file core/ui/spark.js (imported by the four views and tests/spark.test.mjs only). None of the 13 protected folders touched.
Tests: 611/611 (four modules + spark + one-figure-invariance + place/left2/followups + guesses/setup) and 435 pass/0 fail (first-view, more, modules, wording, static-host); npm run check OK; leak-guard OK.
First-view (before/after): net-worth figs 22->20, words 205->200; liabilities words 239->219; expenses, goals equal. Parts count in the worst household rose 0->1 on net-worth and liabilities (budget 5, not in known.json).
Browser: 20 other pages x 2 households (390; 5 pages also 320/dark/largest/hide): 80 pairs byte-identical old vs new. Four changed pages x 6 households x 5 views: 50 of 120 differ (all on intended pages/households), no horizontal overflow, no page errors, only the off-screen drawer is position:fixed. Hide amounts: line label reads "$•••", no svg holds text, debt/goal/expense labels hold no money.
Rules: one filled button kept; no hand-written details; dynamic import only in test files; no model name; trailers Agent/Co-Authored-By/Claude-Session as repo convention.
Findings: see structured output (small).
