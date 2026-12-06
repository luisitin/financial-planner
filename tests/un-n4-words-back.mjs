// tests/un-n4-words-back.mjs -- what usability job un/n4 (2026-11-26, p5-offer-first-view) added on purpose to Job offer
// compare's compute, which older invariance tests digest whole, taken back out, so every other byte is still checked.
//   - career/offer-compare: each option's perYear, vsCurrentYear, ifStockHalvesYear and leftOut, and the result's verdict
//     (the page's headline: which pays more by how much a year). No figure that was there changed.
export function n4Back(key, v) {
  if (key !== "career/offer-compare" || !v || typeof v !== "object" || !("verdict" in v)) return v;
  const { verdict, ...rest } = v;
  if (Array.isArray(rest.options)) rest.options = rest.options.map(({ perYear, vsCurrentYear, ifStockHalvesYear, leftOut, ...o }) => o);
  return rest;
}
