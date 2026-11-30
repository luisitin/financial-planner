// tests/ue-e2-words-back.mjs -- the words track ue/e2 changed on purpose, read back to what they were, so a stored digest made
// before the track (at 521adb8) is met exactly as it stands. Only words: no figure is touched.
//   - the page title "Sharing costs as a couple" is "Sharing costs" (p2-shared-costs-title, 2026-11-30): Help's directory
//     lists page titles, so tests/ud-d1-invariance.test.mjs reads it back.
const TITLES = new Map([["Sharing costs", "Sharing costs as a couple"]]);

/** A copy of `v` with every string that is exactly a renamed page title put back. */
export function e2WordsBack(v) {
  if (typeof v === "string") return TITLES.get(v) ?? v;
  if (Array.isArray(v)) return v.map(e2WordsBack);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, e2WordsBack(x)]));
  return v;
}
