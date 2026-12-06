# Check of 17cfe45 (uk/k2: p10-04, p10-14, p10-15, p10-16)
Verdict: finding closed, ready to land.
- Diff touches only ltc, disability, estate-tax folders, tests/uk-k2-answer-first.test.mjs, tests/sweep-x3.test.mjs (title, commented), tests/first-view.known.json (three entries removed, none raised), CHANGELOG (+1 line).
- Compute: answerOf added to three compute.js; JSON of compute() for family, retired couple, renter, freelancer identical at base and head (estate-tax, disability, ltc family).
- App at 390/320, light/dark, 8 households/states: one filled button on first screen each (<=520 px down), no horizontal overflow, no console errors; save, reload, Back work; hero button opens the care settings in place.
- Tests: module tests, uk-k2, first-view/*, more, modules, wording*, static-host, sweep-x3, golden-estate: 10147 pass; 1 fail (retirement/projection first-view, "still drawing", load-dependent) passes in isolation (183 pass 0 fail). npm run check OK; leak-guard OK.
- Commit: Agent: claude-b, trailer lines match, no model named, one CHANGELOG line.
- Nit: estate tiles to the sentence below have almost no gap on phone (cosmetic).
