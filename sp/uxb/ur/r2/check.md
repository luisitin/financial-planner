# Check of ur r2 (94fb189, c07f17b)
Tests: 1197 run, 1185 pass, 0 fail, 12 todo; npm run check OK; leak-guard OK. Diff files all allowed; compute.js of policies has addKindOf only; holdings compute.js untouched.
Open:
- (3) Repeat tap does nothing: Property -> "Add the home policy" (form opens) -> Back -> tap again: Policies shows the plain list, no form (addOpened stays set; reset only when Policies is drawn without ?add). Same limit as ?edit, but it is the finding's own link.
- (2) CHANGELOG: the insurance line is in twice (94fb189 carries it early, c07f17b adds it again); 94fb189 adds two lines.
- (1) READMEs name tests/ur-r2-insurance-holdings.test.mjs, which does not exist (files are ur-r2-insurance and ur-r2-holdings).
- (1) design-log headings dated 2026-11-26; READMEs say 2026-12-07.
Not undone: no Owner chose line. Two filled buttons on Policies opened by link (hero + Add this policy), as with ?edit.
Allocation view.js:53 words 'pick a class' now sit beside the pill 'kind not known' (lead to know).
