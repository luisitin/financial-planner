// tests/uj-j2-words-back.mjs -- what usability job uj/j2 (2026-11-26, p12-10) added on purpose to a compute that older invariance
// tests digest whole, taken back out, so every other byte is still checked against the commit the digests were written from.
//   - Tax report (reports/tax): `thisYear.careMoves`, Bracket explorer's own flag for whether the child care credit moves the
//     next dollar, so the report gives the same reason for a next dollar above its bracket. No figure changed.
export function j2Back(key, v) {
  if (key !== "reports/tax" || !v || typeof v !== "object" || !v.thisYear || !("careMoves" in v.thisYear)) return v;
  const { careMoves, ...thisYear } = v.thisYear;
  return { ...v, thisYear };
}
