# check c5 (d0bff00)
Closed: duplicates, headline, "confirm" sentence, S18, Settings/Diagnostics PC status.
Open (sev 2): AI helper still amber with the computer on and nobody set a helper up (server DEFAULTS reach ai.settings() as source "properties"); builder's own notDone. CHANGELOG and design-log say "grey" without that limit.
Diff: only allowed files; compute.js additive (0 deleted lines); known.json diagnostics line lowered; 1 CHANGELOG line; trailers right, no model named.
Tests: 736 pass, 0 fail, 12 todo in the 748-test run; check OK; leak-guard OK; first-view-node diagnostics clean, settings S5 4 unchanged. Invariance run did not finish in time (compute change is pure addition).
Pictures read: builder's diag-fam-390, diag-two-320 (no overflow, one filled button). Did not run own server/shots.
