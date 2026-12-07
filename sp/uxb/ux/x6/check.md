# x6 check (e8b90c4, 41acd51 over af7d3f0cfcc5)

Verdict: finding closed, ready to land.

Checked as a layperson (390 px, plus 320 px and dark; shots in check/):
- Fire, family while working: busy heading plus one line "This takes a moment: ...", no grey bar, no button, scrollWidth 390. After the answer: 29 words under the headline, one filled "Will the money last?", More on this with 2 rows. Retired couple at 320 px dark: 21 words, no overflow. Pat and Lee: "More on this" has 2 rows. Empty plan: unchanged.
- Year by year, sam: hero unchanged, "Change the view", a shut "How this is worked out 31 years", More on this. Family at 320 px dark: one filled "Which account pays first? ›", new tap line, "More on this". Empty plan: unchanged.
- No page errors.

Guard:
- Diff limited to the allowed files (fire and cash-flow view.js, README, module.test.mjs, tests/ux-x6-*, year-change-invariance one import and one call, first-view.known.json two lines removed, CHANGELOG). No compute.js and no stored digest json touched.
- Commits: "Agent: claude-b" then the two trailer lines exactly; no model named; one CHANGELOG line each.
- Pinned words changed only with a "(ux/x6 ...)" comment.
- Tests: 694, 682 pass, 0 fail, 12 todo (claude-a lane items). Run were fire, cash-flow and withdrawal-order module tests, ux-x6, first-view, more, modules, wording, static-host, uh-h3, sweep-x3, uf-f3-sentences, odds-words, year-change-invariance, guide, glossary.
- `npm run check` OK. Leak guard OK. first-view-node: no structure findings, no first card over 40 words.
- No Owner-chose line or R9 undone: the part opens itself for changes.

Deviation (disclosed, acceptable): the average-years sentence moved from the lede into How this is worked out (the brief's layout gave 45 words, over S19's 40). The held copy omits it. The design-log entry says so.
