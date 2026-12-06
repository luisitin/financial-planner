// tests/un-n1-words-back.mjs -- what usability batch un, track n1 (2026-11-26 review: p9-projection-dev-notice) changed on purpose
// in Tax, year by year's compute, put back for the older invariance tests that digest whole compute outputs:
//   - the flat-rate note (compute.js flatNote) now says the difference in a person's words and where the switch is. Its old words
//     are written back from the same figures (the rate in the note and `flatTaxes`), so every other byte, and every figure, is
//     still checked against the stored digest.
// tests/un-n1-tax-pages.test.mjs pins the new words. No figure is put back: words only.

const NEW = /^The retirement pages take one flat (\d+)% off money taken from pre-tax accounts: \$[\d,]+ over these years\. At the real rates it comes to \$[\d,]+\. To use them, tap Work out tax at the real rates on Withdrawal order\.$/;

/** `out` as taxes/projection's compute gave it before n1: the flat-rate note in its old words. Any other key, or an output with
 * no such note, is returned as it is. */
export function n1Back(key, out) {
  if (key !== "taxes/projection" || !out || typeof out !== "object" || !Array.isArray(out.notes)) return out;
  if (!out.notes.some((n) => NEW.test(n))) return out;
  const notes = out.notes.map((n) => {
    const m = NEW.exec(n);
    return m ? `The projection pages still use the flat ${m[1]}% setting, which comes to $${Math.round(out.flatTaxes).toLocaleString("en-US")} over the same years; switch Will the money last? to the federal brackets to use these figures.` : n;
  });
  return { ...out, notes };
}
