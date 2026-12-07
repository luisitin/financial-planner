// tests/ut-t7-words-back.mjs -- the words usability track ut/t7 (2026-12-07, p9-wh-hidden-input) changed on purpose in
// Withholding check's compute, put back as they were for the older invariance tests that digest compute's whole output
// (tests/c11-invariance.test.mjs). No figure is touched: only the one note's last words.
//   - "... line on the stub) under What a paycheck withholds." was "... line on the stub) below, and what has been withheld
//     so far this year on the Federal estimate page." (the "withheld so far" box now sits in the paycheck part).
const NOW = "line on the stub) under What a paycheck withholds.";
const WAS = "line on the stub) below, and what has been withheld so far this year on the Federal estimate page.";

/** withholdingWordsBack(d) -> withholding compute's answer `d` with its notes as the code before ut/t7 wrote them (d as is otherwise). */
export function withholdingWordsBack(d) {
  if (!d || !Array.isArray(d.notes)) return d;
  return { ...d, notes: d.notes.map((n) => (typeof n === "string" && n.startsWith("Type the federal tax taken from one paycheck") ? n.replace(NOW, WAS) : n)) };
}
