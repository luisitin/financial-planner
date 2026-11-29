// tests/uc-words-back.mjs -- the words batch uc changed on purpose in the path's asks (owner's usability review, 2026-11-26),
// for the older invariance tests that digest whole compute outputs. Each of those tests puts the words back before its
// digest, so every other byte is still checked against the commit it was written from.
//   - Your month (track c2): the Expenses list's button reads "+ Add another line" (it read "+ Add another expense"), so the
//     spending step's ask names that.
//   - Empty pages (track c3): Policies' button reads "Add this policy" (it read "Add policy"), so the insurance step's ask names that.
export function ucWordsBack(v) {
  if (v === undefined || v === null || typeof v !== "object") return v;
  return JSON.parse(JSON.stringify(v)
    .replaceAll("then tap Add expense, and + Add another line for the next.", "then tap Add expense, and + Add another expense for the next.")
    .replaceAll("then tap Add this policy.", "then tap Add policy."));
}
