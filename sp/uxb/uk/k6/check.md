# Check of 894818e (uk/k6, Federal estimate)
Finding closed. Diff limited to modules/taxes/federal (view.js, README, module.test.mjs), tests/uk-k6-federal-ask.test.mjs, two wording pins (each with a comment), one CHANGELOG line. compute.js/known.js/estimated untouched; core untouched. No stored digest rewritten.
Narrow run: 706 tests, 694 pass, 0 fail, 12 todo (claude-a wording TODOs). npm run check OK. leak-guard OK.
App (own copy on port 9553, stopped): retired couple asks, no overdue/behind/late, no filled button; No, none -> same save as Estimated payments, green line + Undo, Estimated says "You said no tax was taken out", survives reload/Back; Undo restores ask; Yes opens the box with focus. Freelancer still "overdue" (Estimated does not ask there). 320 px/dark: no overflow. Empty/blank: one filled Show my tax, quiet Income link, only "How this is worked out".
Commit trailers: Agent: claude-b + the two trailer lines, no model named, one CHANGELOG line.
Nit: the design-log text is dated 2026-11-26 while today is 2026-12-06.
