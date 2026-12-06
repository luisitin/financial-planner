// tests/ul-l3-words-back.mjs -- what usability batch ul, track l3 (2026-11-26, p12-09) added on purpose to What matters most's
// compute, taken back out for the older invariance tests that digest whole compute outputs (tests/worked-balance-invariance.test.mjs):
//   - scenarios/sensitivity gained the field `tied` (the row that moves the shown measure as far as the biggest, or null; the
//     headline names both). It is taken out before the digest, so every other byte is still checked against the stored one.
// tests/ul-l3-sensitivity.test.mjs pins the new field. No figure is put back: the addition only.

/** `out` as scenarios/sensitivity's compute gave it before l3: without `tied`. Any other key, or a value that is not an object,
 * is returned as it is. */
export function l3Back(key, out) {
  if (key !== "scenarios/sensitivity" || !out || typeof out !== "object" || Array.isArray(out) || !("tied" in out)) return out;
  const { tied, ...rest } = out;
  return rest;
}
