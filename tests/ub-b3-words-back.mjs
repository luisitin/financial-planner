// tests/ub-b3-words-back.mjs -- the words track b3 changed on purpose (owner's usability review, 2026-11-26), for the older
// invariance tests that digest whole compute outputs. Each of those tests puts the words back before its digest, so every
// other byte is still checked against the commit it was written from.
//   - j1-words 1: the match step asks "Ask if Bo's employer adds money when Bo saves for retirement" (it said "Check if Bo's
//     job matches retirement saving"); `wordsBack` puts the old title back anywhere in an output.
//   - Your plan (overview/plan compute) changed its words and order in items 2 to 11 for nearly every household; its figures are
//     checked against 43cb4f0 by tests/ub-b3-plan.test.mjs (tests/ub-b3-digest.mjs), so the older digests leave its output out
//     (`B3_WORDS_MOVED`), with the parts of other outputs that quote it.
export function wordsBack(v) {
  if (v === undefined || v === null || typeof v !== "object") return v;
  return JSON.parse(JSON.stringify(v)
    .replace(/Ask if your employers add money when you save for retirement/g, "Check if your jobs match retirement saving")
    .replace(/Ask if your employer adds money when you save for retirement/g, "Check if your job matches retirement saving")
    .replace(/Ask if ([^"]+?)'s employer adds money when \1 saves for retirement/g, "Check if $1's job matches retirement saving"));
}
/** The compute outputs whose words track b3 moved for most households: Your plan's whole output. */
export const B3_WORDS_MOVED = new Set(["plan"]);
