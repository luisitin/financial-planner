# ui/i1 p13-where-kept -- notes

## Facts (from core/store.js, core/api.js, docs/PLAN.md "On a static host", server/server.mjs)
- Phone opens the web address (static host): no computer serves it, api.base() is blank unless a computer address was typed in Settings.
  store.backend() is "local": the plan lives only in this browser's storage on this device (localStorage). Another browser
  or phone does not see it. No earlier copies exist (Backups needs the computer).
- Served by the owner's own computer (or a typed address that answers): store.backend() is "server": the computer keeps the
  one plan file (data/plan.json) that every device at home opens; every change is also written to this device's browser
  as a working copy (offline copy). The computer also keeps the earlier copies Backups lists (data/backups/).
- Served by the computer but it does not answer right now: backend falls back to "local"; the plan is kept on this device
  and sent when the computer answers.
- Help knows it as ctx.live.pc (= store.backend() === "server", core/app.js); Settings and Backups read store.backend().
- The reviewer's example "If you also run the app on your computer, a second copy is kept there" is NOT true when the phone
  is not connected: a computer running the app on its own keeps a different plan (core/store.js header). Not used.

## Sentence (modules/system/help/where.js, whereKept(pc))
- not connected: "This device keeps your plan."  (5 words: Settings' empty first view is 199 of 200, Help 309 of 310)
- connected:     "Your own computer keeps your plan; this device keeps a copy."
- Dashboard's own (not mine): "It stays on this device" / "It is kept on your own computer" -- agrees.

## Done (commit 2dcc120)
- first view (qa/first-view-node.mjs): Help 309/304 (unchanged), Settings 214/200 (was 213/199; caps 220/200), Backups 85.
- shots in walk/: help-static-390, backups-static-390, settings-static-390, settings-static-320-dark, backups-pc-320 (before the
  sandbox change), help-pc-320. No overflow at 390 or 320 (scrollWidth = width).
- Backups in the sandbox now uses store.backend() like Help and Settings (walk showed the computer sentence on Backups and the
  device sentence on Help in the same sandbox visit).
- checks: listed runs 638 pass / 0 fail (12 todo of claude-a's lane); wide 567/569 then the one digest (worked-balance, system/help
  compute) met by tests/ui-i1-words-back.mjs; check OK; leak-guard OK.
