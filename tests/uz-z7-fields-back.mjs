// tests/uz-z7-fields-back.mjs -- what usability batch uz, track z7 (2026-11-26, p7-ann-hero) added on purpose to Annuities'
// compute, taken back out for the older invariance test that digests whole compute outputs (tests/worked-balance-invariance.test.mjs):
//   - retirement/annuities gained floorNow (the plan's own share of the first retirement year paid by income, the projection's
//     coverage), floorYear (that year) and floorFrom (what pays it). They are taken out before the digest, so every other byte is
//     still checked against the stored one. tests/uz-z7-annuities-floor.test.mjs pins the new fields. No figure is put back.

/** `out` as retirement/annuities' compute gave it before z7: without floorNow, floorYear and floorFrom. Any other key, or a value
 * that is not an object, is returned as it is. */
export function annBack(key, out) {
  if (key !== "retirement/annuities" || !out || typeof out !== "object" || Array.isArray(out)) return out;
  if (!("floorNow" in out) && !("floorYear" in out) && !("floorFrom" in out)) return out;
  const { floorNow, floorYear, floorFrom, ...rest } = out;
  return rest;
}
