## 2026-11-26  Papers named as people say them; the estate pages end with questions (p10-12, p10-11, p10-05)
Finding: Estate documents for one adult listed "Will: You" and "Financial power of attorney: You" under "For the household" after a four-sentence intro, and it and Legacy goals ended with bare page names ("Beneficiaries", "Give some now").
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: rows read "Your will" (one adult, nobody on file, or an adult left unnamed) or "Ruth's will" (each of a couple) under "Your papers" or "For each of you"; "For the household" holds only the guardian; the intro is two short sentences ("Tap the square beside a paper to mark it signed..." unchanged) and the rest one shut part "More about these papers · one lawyer visit" (kind "item", at the intro's size, kept open across a tick); both pages end with "More on this" rows that ask the question and name the page; Legacy goals leaves that card out on a plan with nothing on it yet.
Changed: modules/estate/documents (compute.js: paperName, paperNameIn, paperGroups, adultCount, additions only; view.js; README; module test "S11"), modules/estate/legacy/view.js and README, tests/uo-o3-estate.test.mjs.
Rule: a per-person paper is named with the possessive ("Your will", "Ruth's will"), never "Label: Name"; a household heading holds only what is the household's own.

## 2026-11-26  Beneficiary audit's marks in words (p10-12, p10-16)
Finding: every row of Beneficiary audit began with an empty square, a check mark or a warning sign and no word said what it meant; it looked like a tick box but tapping the row opened its form.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: no new "checked" state (lead's decision); each row's mark is words in the app's pill after the name, "no one named yet" (amber), "looks right" (green), "needs a look" (amber); the row button's spoken name starts "Chase checking: no one named yet, add who"; the line under the headline says "Tap the ones marked “needs a look”"; tapping a row still opens its form.
Changed: modules/estate/beneficiaries/view.js (markOf, rowLabel, additions), its README and module test (words pinned on purpose), tests/uo-o3-estate.test.mjs.
Rule: a mark that carries a meaning is words in a pill, never an emoji alone.
