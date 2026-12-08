// tests/va-a3-words-back.mjs -- what usability job va/a3 (2026-12-08, j7-file-all-count, j7-payroll-no-suggestion) added on
// purpose to Categorize's compute, which older invariance tests digest whole, taken back out, so every other byte is still
// checked:
//   - each suggestion from a rule or from earlier filings carries `sure: true` (the page tells it from a guess);
//   - a money-in payee whose words say pay ("PAYROLL", "DIRECT DEP", "SALARY") gets the guess Pay from a job, where it had
//     no suggestion before (payGuess).
// No count, total or other suggestion changed.
export function a3Back(out) {
  if (!out || !Array.isArray(out.groups)) return out;
  return { ...out, groups: out.groups.map((g) => {
    const s = g.suggestion;
    if (!s) return g;
    if (s.guess && s.why === "it looks like pay from a job") return { ...g, suggestion: null };
    if (!s.sure) return g;
    const { sure, ...was } = s;
    return { ...g, suggestion: was };
  }) };
}
