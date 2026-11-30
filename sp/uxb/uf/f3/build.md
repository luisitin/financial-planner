# uf / f3 build log (claude-b, round 1: items 1 to 4)

Worktree scratchpad/uxb/uf/f3/wt (detached from b6bfb65). Plan: design.md. Before/after pictures: shots/.
Scratch scripts: s/ (fam.mjs, shots.mjs, r1.mjs, cmp1.mjs, seq.mjs).

## Item 1 Forecast counts a regular payment once (done)
- Reproduced on base (shots/1-forecast-before-family.png): Streaming $48 + Streamwell $15.99 + Ironworks Gym $39 each month.
- recurring/compute.js: additive exports kindRowsOf(plan, d), mayHoldOf(plan, d) (Bills' "maybe" test moved from its view);
  recurring/view.js uses kindRowsOf (3 lines changed, imports trimmed). Bills output unchanged (invariance + its tests).
- forecast/compute.js: step 2b pairedCharges(): found outgoing charges billsOf leaves out (held or maybe) are dropped when a
  holder line is counted here and the charge covers no typed line. `pairing: false` = old count. sources.paired when > 0.
- forecast/view.js howWords: one sentence on paired charges.
- Family figures: drops 2026-12-07/2027-01-07/2027-02-07 Streamwell -15.99 and 12th Ironworks -39; spending 16,299.97 ->
  16,135.00; end 32,458.47 -> 32,623.44; lowest 2026-12-12 11,242.01 -> 2026-12-06 11,297.00.
- Other households that move (all with bank files): every "+ regular charges" copy that has typed lines of those kinds (31),
  and fixture cardGapPlan (its own bank lines: Kroger x2, Shell, Chipotle, Netflix, Spotify beside typed Groceries, Gas,
  Eating out, Streaming: -$6,737 over 90 days, those were double counts Bills already leaves out).
- Older digest tests that pinned the forecast of cardGapPlan (tests/month-agree-invariance.test.mjs,
  tests/ue-e2-invariance.mjs) now call forecast with `pairing: false`, one-line comment each (no digest rewritten).
- Tests: tests/uf-f3-forecast.test.mjs (6 pass), tests/uf-f3-invariance.test.mjs (+ .json written from base with
  UF_F3_ROOT=base PRINT=1; 4 pass), tests/uf-f3-plans.mjs (plans helper).
- Checks: forecast, recurring, ue-e2-*, month-agree, one-answer, left-out, split-tags, income, side-income, subscriptions,
  budget, budget-percent, shared-costs, sinking-funds, calendar, life-events, if-something-happens, next-best-action: all
  pass (2 pre-existing TODO in subscriptions). npm run check OK, leak-guard OK.
- Commit (after autosquash): 2d441eb. Later found tests/worked-balance-invariance.test.mjs also pinned cardGapPlan's forecast:
  wired `pairing: false` there too (fixup squashed into 2d441eb).

## Item 2 Order of returns (done, 2516730)
- view: orderSays(d, money) -> small / notWorse / matters; runs, years, averages, note under "How this is worked out" (kind
  how, status "4 runs"; a pinned title failed the first-view S4 check). module.test.mjs gains an S11 test.
- tests/sweep-x3.test.mjs pinned "Same years, three orders": now /For you, .*How this is worked out 4 runs/.
- first-view: 161/13 -> 52/2 words/figs; its entry in tests/first-view.known.json removed (now under budget).

## Item 3 Longevity (done, f37c7b0)
- view: planWords(d, plan, today); plan end once; cards "one in ten live this long"; source line shortened (first view
  249 -> 243 words, entry 250 kept). tests/wording-left.test.mjs pinned the old couple words: updated.

## Item 4 Financial independence (done, 5a9dd7a)
- view: still-working others in the title ("..., with Lee working until 65"); others in sentence; savedWords "now" / "when
  Ana stops work in 2057"; Social Security line "would pay"/"pays"; How this is worked out part (how + what "even in a bad
  run of years" means; 31 words alone failed S7); hold released after the answer (letGo).
- module.test.mjs: #53 rows and S11 states gain the "how" row; N3 test gains the letGo pin. Words "markets" and "in 9 of
  10" avoided (tests/odds-words.test.mjs).
- tests/uf-f3-sentences.test.mjs: first sentence vs compute for every household, pages 2-4 (6 pass).

## Looked at
- shots/*-before-* and *-after-*: forecast family (390 light, 320 dark), blank; sequence retiredCouple/patLee/family/blank;
  longevity retiredCouple/sam/blank; fire patLee/family/blank. Read: forecast-after 320 dark, fire-after patLee, sequence
  after 320 dark, longevity after 320 dark. No sideways scroll, one filled button on fire, none elsewhere.
- Walk (s/walk.mjs, port 9791): Longevity health change -> green line, lede moves to 101/2055, reload keeps it; Order of
  returns and Financial independence open How this is worked out, no errors; Back works. Server stopped.
- Not done this run: Largest text size and amounts-hidden pictures (not taken; the changes are words in existing
  elements); 320 light.

## Checks (final)
- npm run -s check: OK. leak-guard --worktree: OK.
- Module/importer tests: all pass (setup 202/0; forecast, recurring, budget, budget-percent, shared-costs, sinking-funds,
  subscriptions (2 pre-existing TODO), calendar, life-events, if-something-happens, next-best-action, income, side-income,
  fire 37/0, sequence-risk, longevity).
- first-view tests (6 shards + first-view*.test.mjs): 183 pass, 0 fail. more, modules, static-host, wording*: pass.
- WIDE list (tests/*invariance*.test.mjs + module tests of folders with invariance*.json + guide + glossary): 568 tests,
  566 pass, 2 fail on the first run: (a) worked-balance-invariance (cardGapPlan forecast, the intended item-1 move) -> fixed
  by `pairing: false`, now 2/2 pass; (b) ud-d3-invariance "the words did change somewhere": an artifact of this worktree's
  path: the test compares against ../../base, which from here is the uf base copy (b6bfb65), not its own c4e226f; its strict
  per-household equality passed (no figure moved); with UD_D3_BASE unset to a missing path it skips, as at landing.

## For the lead
- DESIGN_LOG entries: design-log.md.
- Guide asks: no button renamed or removed (Fire keeps "Will the money last?" and "What would change it").
- Forecast also moves for fixture cardGapPlan (its own bank lines duplicate typed groceries, gas, dining, streaming):
  90-day spending 22,885.30 -> 16,147.90; those were double counts Bills already leaves out.
- Longevity compute's `suggestion` string is no longer drawn (left in compute so no output moves); can be dropped later.

## Not done (this run's scope is items 1-4; items 5-7 are the second run's)

# Round 2 (claude-b, items 5 to 7)
Scratch: s/shots2.mjs (before/after pictures of 5-7; investor household = qa/fixtures/investments-plan.mjs as p6 used it,
family for 7). Tests for 5-7: tests/uf-f3-round2.test.mjs.

## Item 5 Performance headline (done, b643da1)
- Reproduced on base (shots/5-performance-before-full.png): "+15.0% a year" over Brokerage alone ($151,000 of $971,000 in
  investment accounts).
- words.js measuredPart/heroTitle/heroPart/shareOfWhole; view hero uses them. Now: "Brokerage: +15.0% a year" / "Only
  Brokerage counts here: it holds 16% of your investments. From 9/16/2025 ...". Every account counted: as before.
- No compute.js changed. first-view 87/0 before and after (the qa households have no two saved points). check OK, leak OK.
- Tests: uf-f3-round2 (2 pass), performance module.test (18 pass).
- Not done from the reviewer's fix: hiding "You earned" and the duplicate Brokerage card (not this item's ask: headline only).

## Item 6 Rebalance first view (done, see git log: "Rebalance gives the answer first")
- Reproduced on base (shots/6-rebalance-before-full.png): filled "Use this amount" in the optional box; trades below the fold;
  "Sell FXAIX sell", "Buy Bonds buy" (pill repeats the verb, amber/green used for sell/buy).
- view.js: answerWords(d, money) (exported) is the lede; "The trades" card right after the hero (records, no pill, buy
  sub "pick a fund of this kind"); notes after it; parts card: "I have new money to invest" (kind own, status "none
  yet"/amount, outlined "Show what it buys", saves via ui.undoable, stays open, green "Saved. <new answer>" + Undo,
  "New money put back as it was." after Undo), "Try a trade", "How this is worked out" (where sells come from + the band).
  "The biggest gap is ..." clause dropped from the lede (less is more; the trades say it).
- Caught in the walk: compute's trades ignore new money, so the new-money sentence says "helps but is not enough on its
  own; the full rebalance below moves $179,850" (not "moving $X more fixes the rest", which was untrue).
- No filled button on the answer (none needed: nothing on it is a save). first-view 49/0/0/0/1/0 before and after.
- module.test.mjs: three tests read "Try a trade" alone through P.trade() (pinned states now include money and how);
  comment "page's one filled button is Use this amount" changed. Tests: uf-f3-round2 4 pass, rebalance 16 pass,
  investments.test, uc-c3-empty-pages pass. Walk (s/walk2.mjs): save -> green line + Undo, Undo -> back, reload, Back ok.
- Follow-up commit 003f7db: the part's title "I have new money to invest" (6 words) became "New money to invest" (a named
  own part is 2-4 words, first-view S4) and its box "How much". Kept as its own commit (a fixup into 8344846 would have
  rebased over the CHANGELOG lines of the next commit).

## Item 7 Goal prioritizer (done, 2061348)
- Reproduced on base (shots/7-prioritizer-before-family.png): green "on time (6/30/2027)" under "needs $1,189 a month ·
  gets $400 now"; "Left over $1,548 / every dated goal on time"; no hero.
- view.js: answerOf(d) (exported) hero: "Every goal can arrive on time" / "All 4 get less than they need today; with the
  amounts below, all arrive on time." (other cases: on track, not every goal, no dates yet). rowStates(r): amber "behind
  today" first when current < needed, then green "on time with this amount (date)" / amber "N late with this amount" /
  red "nothing left for it". Tiles "You can put toward goals" / "Left after every goal" ("a month"). Card "The amounts we
  suggest"; the muted "Must-haves first..." and the "$X a month is left after every goal ..." line moved into the one
  quiet part (more.js, kind own, "Set my own numbers", was a hand-written <details> "How much for goals"), which opens after
  its Save with "Saved. <answer title>." "Use these amounts" with green line + Undo kept (batch ue).
- first-view: 160/15/0/2/1/1 -> 155/14/0/2/1/1; tests/first-view.known.json prioritizer figs 15 -> 14 (down only).
- module.test.mjs gains an S11 test (the page now uses the helper). goals/goals not touched (the Goals page already says
  "behind"; the two pages now agree on today).
- Walk (s/walk3.mjs, family): Use these amounts -> green line with Undo, hero turns to "Your goals are on track"; Undo ->
  "Your own monthly amounts are back." and the hero back; Set my own numbers $1,000 -> "Saved. Not every goal can arrive
  on time.", part open; reload keeps it; Back ok. No errors.

## Looked at (round 2)
- 5: before/after full (390 light), 320 dark after (read), blank. 6: before/after full, after-saved (read), 320 dark
  (text: no sideways scroll), blank. 7: before/after family, 320 dark after (read), blank. scrollWidth = viewport in every
  after picture (after2-text.json). Not taken: Largest text size and amounts-hidden pictures (words in existing elements).

## Checks (round 2, final)
- npm run -s check: OK. leak-guard --worktree: OK.
- Changed modules + importers + first-view shards + more + modules + wording* + static-host + uf-f3-* (s/final-tests.log):
  708 tests, 696 pass, 0 fail, 12 todo (claude-a's wording slips, pre-existing).
- first-view (qa/first-view-node.mjs): performance 87/0 -> 87/0; rebalance 49/0 -> 49/0; prioritizer 160/15 -> 155/14
  (counts file lowered 15 -> 14).
- WIDE list (tests/*invariance*.test.mjs + guide + glossary + module tests of folders with invariance*.json, 41 files,
  s/wide2.log): 568 tests, 567 pass, 1 fail: ud-d3-invariance "the words did change somewhere", the same path artifact as
  round 1 (it reads ../../base, which from this worktree is the uf base b6bfb65, not its own c4e226f); with UD_D3_BASE
  pointing nowhere it skips, as at landing. No digest rewritten, no words-back helper needed (no stored digest pinned
  the words changed this round).
- No compute.js in round 2's diff (performance words.js and three views only).

## For the lead (round 2)
- DESIGN_LOG entries for items 5-7: design-log.md.
- Guide asks: no button an ask names was renamed or removed ("Use these amounts" kept on the prioritizer; rebalance's
  "Use this amount" is now "Show what it buys" inside "New money to invest": no guide ask names it).
- Rebalance compute: the full trade list is worked out without the new money (sells $179,850 with or without $10,000 new
  money); the page now says so plainly instead of implying the new money shrinks the trades. Worth a look whether the
  trades should net the new money first (a figure change, not made here).
- Performance: the reviewer also proposed hiding "You earned" when within a point and dropping the duplicate per-account
  card when one account is measured; not done (outside this item's headline ask).

## Not done (round 2)
- Largest text size and amounts-hidden pictures were not taken for 5-7 (the changes are words and order in existing kit
  elements); 320 light not taken.
