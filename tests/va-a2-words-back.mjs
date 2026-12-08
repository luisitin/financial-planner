// tests/va-a2-words-back.mjs -- the words usability batch va, track a2 (2026-12-07 review: p3-accounts-first,
// p3-empty-pages-heading-sentence) changed on purpose on Account detail, put back as they were, for the older invariance tests
// that digest that page's drawn text (tests/worked-balance-invariance.test.mjs). No figure is put back: the words only.
//   - With no account, the page's first card says the state and the way on: "No account to show yet" and one short
//     sentence, where it said "Your accounts, one at a time" and a longer one. This puts the old headline and sentence back.
//   - The one filled button moved from "Add this balance" to "Update this balance on Net worth": a class only, not drawn text.
// tests/va-a2-own-pages.test.mjs pins the new words.

export const OLD_HERO = ["Your accounts, one at a time", "Once you add an account (checking, savings, a card, a retirement account), this page shows its balance over time, what goes in and out of it, and your notes on it."];
export const NEW_HERO = ["No account to show yet", "Add your first account on Net worth; this page then shows its balance over time, what goes in and out, and your notes."];

/** Account detail's drawn text with its empty first card in the words it had before va/a2. Any other text is returned as it is. */
export function a2AccountsBack(text) {
  if (typeof text !== "string" || !text.includes(NEW_HERO[0]) || !text.includes(NEW_HERO[1])) return text;
  return text.split(NEW_HERO[0]).join(OLD_HERO[0]).split(NEW_HERO[1]).join(OLD_HERO[1]);
}
